import asyncio
import json
import re
import urllib.parse
from typing import Any, Dict, List, Optional, Tuple

import httpx

from .config import Settings
from .demo_data import (
    SAMPLE_FIELD_DEFS,
    SAMPLE_FORM_TITLE,
    SAMPLE_TRANSLATIONS,
    get_demo_checklist,
    get_demo_eligibility_criteria,
    get_demo_fields,
    get_demo_instructions,
    get_demo_official_sources,
)
from .models import (
    AnalyzeDocumentRequest,
    AnalyzeDocumentResponse,
    ChatRequest,
    ChatResponse,
    ChecklistDocumentItem,
    CriterionEvaluation,
    EligibilityCheckRequest,
    EligibilityCheckResponse,
    EligibilityCriterion,
    ExplainFieldRequest,
    ExplainFieldResponse,
    FormFieldExplanation,
    LanguageCode,
    OfficialSource,
    SUPPORTED_LANGUAGES,
    TranslateRequest,
    TranslateResponse,
)
from .ocr_engine import extract_form_structure


class GeminiServiceError(Exception):
    """Structured error raised when live Gemini API fails (never silently faked)."""

    def __init__(self, message: str, status_code: int = 502, error_code: str = "GEMINI_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code


DISCLAIMER_TEXT = (
    "Guidance Only: FormSense explains form text based strictly on your uploaded document. "
    "It does not guarantee eligibility, scheme approval, or submission outcomes. "
    "Always verify final deadlines and rules on the official government portal before submitting."
)


# Verified multilingual knowledge fragments for common government form concepts (used in local/offline mode)
CONCEPT_GLOSSARY: List[Dict[str, Any]] = [
    {
        "keywords": ["full name", "applicant name", "name of applicant", "candidate name", "student name"],
        "term": "Applicant Name",
        "example": "As printed on Aadhaar / official ID (e.g., Ananya Rao)",
        "instructions": "Write in CAPITAL letters matching your primary ID proof.",
        "mistakes": "Using nicknames or mismatched initials.",
        "tr": {
            "en": "Enter your complete legal name exactly as printed on your official ID / Aadhaar.",
            "kn": "ನಿಮ್ಮ ಅಧಿಕೃತ ಗುರುತಿನ ಚೀಟಿ / ಆಧಾರ್‌ನಲ್ಲಿರುವಂತೆಯೇ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपने आधिकारिक पहचान पत्र / आधार के अनुसार अपना पूरा नाम दर्ज करें।",
            "ta": "உங்கள் அதிகாரப்பூர்வ அடையாள அட்டை / ஆதாரில் உள்ளபடி உங்கள் முழுப் பெயரை உள்ளிடவும்.",
            "te": "మీ అధికారిక గుర్తింపు కార్డు / ఆధార్‌లో ఉన్న విధంగా మీ పూర్తి పేరును నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ ഔദ്യോഗിക തിരിച്ചറിയൽ കാർഡ് / ആധാർ പ്രകാരം മുഴുവൻ പേര് നൽകുക.",
            "mr": "तुमच्या अधिकृत ओळखपत्रावर / आधारवर असलेल्याप्रमाणे तुमचे पूर्ण नाव लिहा.",
            "bn": "আপনার সরকারি পরিচয়পত্র / আধার অনুযায়ী পুরো নাম লিখুন।",
            "gu": "તમારા સત્તાવાર ઓળખપત્ર / આધાર મુજબ તમારું પૂરું નામ દાખલ કરો.",
        },
    },
    {
        "keywords": ["aadhaar", "aadhar", "uid", "virtual id"],
        "term": "Aadhaar / VID",
        "example": "12-digit Aadhaar number (e.g., 4321 8765 9012)",
        "instructions": "Enter the applicant's 12-digit Aadhaar or 16-digit Virtual ID carefully.",
        "mistakes": "Entering a family member's Aadhaar or mistyping digits.",
        "tr": {
            "en": "Enter your 12-digit Aadhaar identity number or 16-digit Virtual ID.",
            "kn": "ನಿಮ್ಮ 12-ಅಂಕಿಯ ಆಧಾರ್ ಸಂಖ್ಯೆ ಅಥವಾ 16-ಅಂಕಿಯ ವರ್ಚುವಲ್ ಐಡಿ ನಮೂದಿಸಿ.",
            "hi": "अपना 12-अंकीय आधार नंबर या 16-अंकीय वर्चुअल आईडी दर्ज करें।",
            "ta": "உங்கள் 12 இலக்க ஆதார் எண் அல்லது 16 இலக்க மெய்நிகர் ஐடியை உள்ளிடவும்.",
            "te": "మీ 12-అంకెల ఆధార్ నంబర్ లేదా 16-అంకెల వర్చువల్ ఐడిని నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ 12 അക്ക ആധാർ നമ്പർ അല്ലെങ്കിൽ 16 അക്ക വിർച്വൽ ഐഡി നൽകുക.",
            "mr": "तुमचा 12 अंकी आधार क्रमांक किंवा 16 अंकी व्हर्च्युअल आयडी लिहा.",
            "bn": "আপনার ১২-অঙ্কের আধার নম্বর বা ১৬-অঙ্কের ভার্চুয়াল আইডি লিখুন।",
            "gu": "તમારો 12-અંકનો આધાર નંબર અથવા 16-અંકનો વર્ચ્યુઅલ ID લખો.",
        },
    },
    {
        "keywords": ["annual", "family income", "yearly income", "income"],
        "term": "Annual Family Income",
        "example": "Amount printed on your official Income Certificate (e.g., 180000)",
        "instructions": "Enter total yearly household income as stated on your valid Income Certificate.",
        "mistakes": "Entering monthly income instead of yearly income, or guessing without checking the certificate.",
        "tr": {
            "en": "Enter the total yearly income of your family as stated on your income documents.",
            "kn": "ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ವರ್ಷದ ಒಟ್ಟು ಆದಾಯವನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ.",
            "hi": "अपने परिवार की कुल वार्षिक आय यहाँ दर्ज करें।",
            "ta": "உங்கள் குடும்பத்தின் மொத்த ஆண்டு வருமானத்தை இங்கே உள்ளிடவும்.",
            "te": "మీ కుటుంబం యొక్క మొత్తం వార్షిక ఆదాయాన్ని ఇక్కడ నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ കുടുംബത്തിന്റെ ആകെ വാർഷിക വരുമാനം ഇവിടെ നൽകുക.",
            "mr": "तुमच्या कुटुंबाचे एकूण वार्षिक उत्पन्न येथे लिहा.",
            "bn": "আপনার পরিবারের মোট বার্ষিক আয় এখানে লিখুন।",
            "gu": "તમારા કુટુંબની કુલ વાર્ષિક આવક અહીં લખો.",
        },
    },
    {
        "keywords": ["date of birth", "dob", "birth date"],
        "term": "Date of Birth",
        "example": "DD/MM/YYYY (e.g., 14/08/2005)",
        "instructions": "Match the exact date of birth shown on your birth certificate, school record, or Aadhaar.",
        "mistakes": "Swapping day and month formats.",
        "tr": {
            "en": "Enter your date of birth matching your official school or identity documents.",
            "kn": "ನಿಮ್ಮ ಅಧಿಕೃತ ದಾಖಲೆಗಳಿಗೆ ಹೊಂದಿಕೆಯಾಗುವಂತೆ ನಿಮ್ಮ ಹುಟ್ಟಿದ ದಿನಾಂಕವನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपने आधिकारिक दस्तावेजों के अनुसार जन्मतिथि दर्ज करें।",
            "ta": "உங்கள் அதிகாரப்பூர்வ ஆவணங்களின்படி பிறந்த தேதியை உள்ளிடவும்.",
            "te": "మీ అధికారిక పత్రాల ప్రకారం పుట్టిన తేదీని నమోదు చేయండి.",
            "ml": "ഔദ്യോഗിക രേഖകളിലുള്ളതുപോലെ ജനനത്തീയതി നൽകുക.",
            "mr": "तुमच्या अधिकृत कागदपत्रांनुसार जन्मतारीख लिहा.",
            "bn": "সরকারি নথি অনুযায়ী আপনার জন্মতারিখ লিখুন।",
            "gu": "સત્તાવાર દસ્તાવેજો મુજબ તમારી જન્મ તારીખ લખો.",
        },
    },
    {
        "keywords": ["ifsc", "bank account", "account number", "passbook"],
        "term": "Bank / IFSC Details",
        "example": "Active account number & 11-character IFSC (e.g., SBIN0001234)",
        "instructions": "Copy account number and IFSC directly from the first page of your active bank passbook.",
        "mistakes": "Confusing '0' (zero) with 'O' in IFSC, or entering a dormant account.",
        "tr": {
            "en": "Enter your active bank account or IFSC branch code from your bank passbook.",
            "kn": "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿರುವ ಸಕ್ರಿಯ ಖಾತೆ ಸಂಖ್ಯೆ ಅಥವಾ IFSC ಕೋಡ್ ನಮೂದಿಸಿ.",
            "hi": "अपनी बैंक पासबुक से सक्रिय खाता संख्या या IFSC कोड दर्ज करें।",
            "ta": "உங்கள் வங்கி பாஸ்புக்கில் உள்ள கணக்கு எண் அல்லது IFSC குறியீட்டை உள்ளிடவும்.",
            "te": "మీ బ్యాంక్ పాస్‌బుక్ నుండి ఖాతా నంబర్ లేదా IFSC కోడ్ నమోదు చేయండి.",
            "ml": "ബാങ്ക് പാസ്ബുക്കിൽ നിന്നുള്ള അക്കൗണ്ട് നമ്പർ അല്ലെങ്കിൽ IFSC കോഡ് നൽകുക.",
            "mr": "तुमच्या बँक पासबुकवरून खाते क्रमांक किंवा IFSC कोड लिहा.",
            "bn": "আপনার ব্যাংক পাসবুক থেকে অ্যাকাউন্ট নম্বর বা IFSC কোড লিখুন।",
            "gu": "તમારી બેંક પાસબુકમાંથી ખાતા નંબર અથવા IFSC કોડ દાખલ કરો.",
        },
    },
    {
        "keywords": ["caste", "category", "sc/st", "obc", "ews", "reservation"],
        "term": "Social Category / Caste",
        "example": "General / OBC / SC / ST / EWS (and Certificate RD No. if applicable)",
        "instructions": "Select your category and enter certificate details only if applying under a reserved category.",
        "mistakes": "Claiming a reserved category without a valid government-issued certificate.",
        "tr": {
            "en": "Select or enter your social category and certificate number if applicable.",
            "kn": "ಅನ್ವಯವಾಗಿದ್ದಲ್ಲಿ ನಿಮ್ಮ ಸಾಮಾಜಿಕ ವರ್ಗ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.",
            "hi": "लागू होने पर अपनी सामाजिक श्रेणी और प्रमाण पत्र विवरण दर्ज करें।",
            "ta": "பொருந்தினால் உங்கள் சமூகப் பிரிவு மற்றும் சான்றிதழ் விவரங்களை உள்ளிடவும்.",
            "te": "వర్తిస్తే మీ సామాజిక వర్గం మరియు ధృవీకరణ పత్రం వివరాలను నమోదు చేయండి.",
            "ml": "ബാധകമാണെങ്കിൽ നിങ്ങളുടെ വിഭാഗവും സർട്ടിഫിക്കറ്റ് വിവരങ്ങളും നൽകുക.",
            "mr": "लागू असल्यास तुमचा सामाजिक प्रवर्ग आणि प्रमाणपत्र तपशील लिहा.",
            "bn": "প্রযোজ্য হলে আপনার সামাজিক বিভাগ এবং শংসাপত্রের বিবরণ লিখুন।",
            "gu": "લાગુ પડતું હોય તો તમારી સામાજિક શ્રેણી અને પ્રમાણપત્ર વિગતો લખો.",
        },
    },
    {
        "keywords": ["percentage", "marks", "cgpa", "grade", "qualifying exam", "marksheet"],
        "term": "Academic Marks / Percentage",
        "example": "Aggregate percentage from your latest marksheet (e.g., 78.5%)",
        "instructions": "Use your most recent qualifying exam marksheet to compute the exact figure.",
        "mistakes": "Approximating marks or omitting failed/mandatory subjects.",
        "tr": {
            "en": "Enter the marks or percentage achieved in your previous qualifying examination.",
            "kn": "ನಿಮ್ಮ ಹಿಂದಿನ ಅರ್ಹತಾ ಪರೀಕ್ಷೆಯಲ್ಲಿ ಪಡೆದ ಅಂಕಗಳು ಅಥವಾ ಶೇಕಡಾವಾರು (%) ನಮೂದಿಸಿ.",
            "hi": "अपनी पिछली अर्हक परीक्षा में प्राप्त अंक या प्रतिशत दर्ज करें।",
            "ta": "உங்கள் முந்தைய தகுதித் தேர்வில் பெற்ற மதிப்பெண் அல்லது சதவீதத்தை உள்ளிடவும்.",
            "te": "మీ మునుపటి అర్హత పరీక్షలో పొందిన మార్కులు లేదా శాతాన్ని నమోదు చేయండి.",
            "ml": "മുൻ യോഗ്യതാ പരീക്ഷയിൽ നേടിയ മാർക്കോ ശതമാനമോ നൽകുക.",
            "mr": "मागील पात्रता परीक्षेत मिळालेले गुण किंवा टक्केवारी लिहा.",
            "bn": "পূর্ববর্তী পরীক্ষায় প্রাপ্ত নম্বর বা শতাংশ লিখুন।",
            "gu": "અગાઉની લાયકાત પરીક્ષામાં મેળવેલ ગુણ અથવા ટકાવારી લખો.",
        },
    },
    {
        "keywords": ["institution", "college", "school", "university", "aishe", "dise"],
        "term": "Institution Details",
        "example": "Official registered name of your school/college",
        "instructions": "Enter the complete official name and code (if requested) of your current educational institution.",
        "mistakes": "Using short abbreviations instead of the registered college/school name.",
        "tr": {
            "en": "Enter the official name or code of your current school, college, or institution.",
            "kn": "ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಶಾಲೆ, ಕಾಲೇಜು ಅಥವಾ ಸಂಸ್ಥೆಯ ಅಧಿಕೃತ ಹೆಸರು/ಕೋಡ್ ನಮೂದಿಸಿ.",
            "hi": "अपने वर्तमान स्कूल, कॉलेज या संस्थान का आधिकारिक नाम या कोड दर्ज करें।",
            "ta": "உங்கள் தற்போதைய பள்ளி அல்லது கல்லூரியின் அதிகாரப்பூர்வ பெயர்/குறியீட்டை உள்ளிடவும்.",
            "te": "మీ ప్రస్తుత పాఠశాల లేదా కళాశాల అధికారిక పేరు/కోడ్‌ను నమోదు చేయండి.",
            "ml": "നിലവിലെ സ്കൂൾ അല്ലെങ്കിൽ കോളേജിന്റെ ഔദ്യോഗിക പേര്/കോഡ് നൽകുക.",
            "mr": "तुमच्या सध्याच्या शाळेचे किंवा महाविद्यालयाचे अधिकृत नाव/कोड लिहा.",
            "bn": "আপনার বর্তমান স্কুল বা কলেজের সরকারি নাম বা কোড লিখুন।",
            "gu": "તમારી વર્તમાન શાળા કે કોલેજનું સત્તાવાર નામ અથવા કોડ લખો.",
        },
    },
    {
        "keywords": ["address", "domicile", "residence", "pincode", "district", "state", "taluk"],
        "term": "Address / Residence",
        "example": "House No., Street, Village/City, District, State, PIN Code",
        "instructions": "Write your permanent/correspondence address with the correct 6-digit PIN code.",
        "mistakes": "Wrong PIN code or missing district/taluk details.",
        "tr": {
            "en": "Enter your complete residential or permanent address as shown on your address proof.",
            "kn": "ನಿಮ್ಮ ವಿಳಾಸ ದಾಖಲೆಯಲ್ಲಿರುವಂತೆ ಪೂರ್ಣ ವಾಸಸ್ಥಳ ಅಥವಾ ಶಾಶ್ವತ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपने पते के प्रमाण पत्र के अनुसार पूरा आवासीय या स्थायी पता लिखें।",
            "ta": "உங்கள் முகவரிச் சான்றில் உள்ளபடி முழு முகவரியை உள்ளிடவும்.",
            "te": "మీ చిరునామా రుజువులో ఉన్నట్లుగా పూర్తి నివాస చిరునామాను నమోదు చేయండి.",
            "ml": "വിലാസ രേഖയിലുള്ളതുപോലെ പൂർണ്ണമായ മേൽവിലാസം നൽകുക.",
            "mr": "तुमच्या पत्त्याच्या पुराव्यानुसार संपूर्ण राहता किंवा कायमचा पत्ता लिहा.",
            "bn": "ঠিকানার প্রমাণপত্র অনুযায়ী আপনার সম্পূর্ণ ঠিকানা লিখুন।",
            "gu": "સરનામાના પુરાવા મુજબ તમારું પૂરું સરનામું દાખલ કરો.",
        },
    },
    {
        "keywords": ["mobile", "phone", "email", "contact"],
        "term": "Contact Details",
        "example": "Active 10-digit mobile number or valid email address",
        "instructions": "Provide an active contact number/email where you can receive OTPs and status alerts.",
        "mistakes": "Entering an inactive phone number or misspelled email.",
        "tr": {
            "en": "Provide an active phone number or email address for application alerts and OTPs.",
            "kn": "ಅರ್ಜಿ ಮಾಹಿತಿ ಮತ್ತು OTP ಪಡೆಯಲು ಸಕ್ರಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಇಮೇಲ್ ನಮೂದಿಸಿ.",
            "hi": "आवेदन अपडेट और OTP के लिए सक्रिय मोबाइल नंबर या ईमेल दर्ज करें।",
            "ta": "விண்ணப்பத் தகவல்கள் மற்றும் OTP பெற செயலில் உள்ள எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.",
            "te": "దరఖాస్తు సమాచారం మరియు OTP కోసం యాక్టివ్ ఫోన్ నంబర్ లేదా ఇమెయిల్ నమోదు చేయండి.",
            "ml": "അപ്ഡേറ്റുകളും OTP-യും ലഭിക്കാൻ സജീവമായ ഫോൺ നമ്പറോ ഇമെയിലോ നൽകുക.",
            "mr": "अर्जाचे अपडेट्स आणि OTP मिळण्यासाठी सक्रिय मोबाईल नंबर किंवा ईमेल लिहा.",
            "bn": "আবেদনের আপডেট এবং OTP পেতে সক্রিয় মোবাইল নম্বর বা ইমেল দিন।",
            "gu": "અરજીના અપડેટ્સ અને OTP માટે સક્રિય મોબાઇલ નંબર અથવા ઇમેઇલ લખો.",
        },
    },
]

GENERIC_LANG_PREFIX = {
    "en": "Provide the requested detail for",
    "kn": "ಈ ಕ್ಷೇತ್ರಕ್ಕೆ ಅಗತ್ಯವಿರುವ ಮಾಹಿತಿಯನ್ನು ನಮೂದಿಸಿ:",
    "hi": "इस फ़ील्ड के लिए आवश्यक जानकारी दर्ज करें:",
    "ta": "இந்தப் புலத்திற்கான தேவையான விவரத்தை உள்ளிடவும்:",
    "te": "ఈ ఫీల్డ్ కోసం అవసరమైన వివరాలను నమోదు చేయండి:",
    "ml": "ഈ ഫീൽഡിന് ആവശ്യമായ വിവരങ്ങൾ നൽകുക:",
    "mr": "या रकान्यासाठी आवश्यक माहिती भरा:",
    "bn": "এই ঘরটির জন্য প্রয়োজনীয় তথ্য লিখুন:",
    "gu": "આ ક્ષેત્ર માટે જરૂરી માહિતી દાખલ કરો:",
}


def _match_glossary(field_text: str) -> Optional[Dict[str, Any]]:
    lower = field_text.lower()
    for entry in CONCEPT_GLOSSARY:
        if any(kw in lower for kw in entry["keywords"]):
            return entry
    return None


def _extract_json_block(raw: str) -> Dict[str, Any]:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


async def _call_llm_json(
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    image_base64: Optional[str] = None,
    mime_type: Optional[str] = None,
) -> Tuple[Dict[str, Any], str]:
    """Call Gemini (with optional multimodal inlineData) or OpenAI and validate JSON response."""
    if settings.llm_provider == "gemini":
        model_name = settings.gemini_model.strip().removeprefix("models/") or "gemini-3.5-flash-lite"
        parts: List[Dict[str, Any]] = []
        if image_base64 and mime_type:
            clean_b64 = re.sub(r"^data:[^;]+;base64,", "", image_base64)
            parts.append({"inlineData": {"mimeType": mime_type, "data": clean_b64}})
        parts.append({"text": user_prompt})

        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "temperature": 0.15,
                "responseMimeType": "application/json",
            },
        }
        candidate_models = [model_name]
        if model_name != "gemini-3.5-flash":
            candidate_models.append("gemini-3.5-flash")

        resp = None
        for active_model in candidate_models:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{urllib.parse.quote(active_model)}:generateContent?key={urllib.parse.quote(settings.gemini_api_key)}"
            )
            for attempt in range(2):
                try:
                    async with httpx.AsyncClient(timeout=60.0) as client:
                        resp = await client.post(url, json=payload)
                except httpx.RequestError as exc:
                    if attempt < 1:
                        await asyncio.sleep(1.0)
                        continue
                    raise GeminiServiceError(
                        f"Network error contacting Google Gemini API: {exc}",
                        status_code=502,
                        error_code="GEMINI_NETWORK_ERROR",
                    ) from exc

                if resp.status_code in (500, 502, 503):
                    if attempt < 1:
                        await asyncio.sleep(1.2)
                        continue
                    break
                break
            if resp is not None and resp.status_code not in (500, 502, 503):
                break

        assert resp is not None
        if not resp.is_success:
            raw_err = resp.text
            lower_err = raw_err.lower()
            if resp.status_code in (401, 403) or (
                resp.status_code == 400 and ("api key" in lower_err or "api_key_invalid" in lower_err)
            ):
                raise GeminiServiceError(
                    "Invalid Google Gemini API key. Verify GEMINI_API_KEY in your environment.",
                    status_code=401,
                    error_code="GEMINI_INVALID_KEY",
                )
            if resp.status_code == 429 or "quota" in lower_err or "resource_exhausted" in lower_err:
                raise GeminiServiceError(
                    "Gemini API quota exceeded or rate-limited. Please wait and retry.",
                    status_code=429,
                    error_code="GEMINI_QUOTA_EXCEEDED",
                )
            raise GeminiServiceError(
                f"Gemini API returned HTTP {resp.status_code}: {raw_err[:220]}",
                status_code=502,
                error_code="GEMINI_UPSTREAM_ERROR",
            )

        try:
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return _extract_json_block(text), "gemini"
        except Exception as exc:
            raise GeminiServiceError(
                f"Gemini returned an invalid or malformed JSON response: {exc}",
                status_code=502,
                error_code="GEMINI_INVALID_JSON",
            ) from exc

    if settings.llm_provider == "openai":
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {settings.openai_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": settings.openai_model,
            "temperature": 0.15,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
        text = data["choices"][0]["message"]["content"]
        return _extract_json_block(text), "openai"

    raise RuntimeError("No LLM API key configured")


def _extract_checklist_from_text(text: str) -> List[ChecklistDocumentItem]:
    """Strictly extract document requirements mentioned in the uploaded form text."""
    lower = text.lower()
    candidates = [
        ("aadhaar", "Aadhaar Card"),
        ("income certificate", "Income Certificate"),
        ("caste certificate", "Caste / Category Certificate"),
        ("marksheet", "Academic Marksheet"),
        ("marks card", "Academic Marks Card"),
        ("passbook", "Bank Passbook Copy"),
        ("photograph", "Passport-Size Photograph"),
        ("photo", "Passport-Size Photograph"),
        ("residence certificate", "Residence / Domicile Certificate"),
        ("domicile", "Domicile / Residence Certificate"),
        ("bonafide", "Bonafide Student Certificate"),
        ("pan card", "PAN Card"),
        ("ration card", "Ration Card"),
        ("birth certificate", "Birth Certificate"),
        ("transfer certificate", "Transfer Certificate"),
    ]
    found: List[ChecklistDocumentItem] = []
    seen_names = set()
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    for kw, display_name in candidates:
        if kw in lower and display_name not in seen_names:
            seen_names.add(display_name)
            matching_line = next((ln for ln in lines if kw in ln.lower()), "")
            line_lower = matching_line.lower()
            if any(opt in line_lower for opt in ["only if", "if applicable", "optional", "where applicable"]):
                req_type = "optional"
            elif any(unc in line_lower for unc in ["if outside", "if required", "subject to", "may be"]):
                req_type = "unclear"
            else:
                req_type = "required"

            reason = (
                f'Mentioned in form text: "{matching_line[:160]}"'
                if matching_line
                else f'Keyword "{kw}" detected in uploaded form text.'
            )
            found.append(
                ChecklistDocumentItem(
                    id=f"doc_{len(found)+1}",
                    name=display_name,
                    requirement_type=req_type,
                    reason_from_form=reason,
                    status="missing",
                )
            )
    return found


def _extract_eligibility_from_text(text: str) -> List[EligibilityCriterion]:
    """Extract eligibility rules explicitly stated in the uploaded text."""
    criteria: List[EligibilityCriterion] = []
    for idx, line in enumerate(text.splitlines()):
        clean = line.strip(" -•*\t")
        lower = clean.lower()
        if len(clean) < 18:
            continue
        if any(
            kw in lower
            for kw in ["must not exceed", "minimum", "eligible", "income", "marks", "resident", "domicile", "age limit", "at least"]
        ) and not clean.endswith("?"):
            key = None
            if "income" in lower:
                key = "annual_income"
            elif "mark" in lower or "%" in lower or "percent" in lower:
                key = "previous_percentage"
            elif "resident" in lower or "domicile" in lower:
                key = "is_resident_enrolled"
            elif "bank" in lower or "aadhaar" in lower:
                key = "has_aadhaar_bank"
            criteria.append(
                EligibilityCriterion(
                    id=f"crit_{len(criteria)+1}",
                    criterion_name=f"Stated Requirement #{len(criteria)+1}",
                    stated_rule=clean[:220],
                    simple_explanation=f"Extracted from form text: {clean[:220]}",
                    user_field_key=key,
                )
            )
        if len(criteria) >= 6:
            break
    return criteria


def _deterministic_analyze_form(req: AnalyzeDocumentRequest) -> AnalyzeDocumentResponse:
    """Parse real OCR text deterministically without inventing unstated fields or rules."""
    structure = extract_form_structure(req.extracted_text)
    lang = req.target_language

    raw_candidates = structure.fields or structure.labels
    # Fallback to non-empty lines if form uses unconventional layout
    if not raw_candidates:
        raw_candidates = [
            ln.strip()
            for ln in req.extracted_text.splitlines()
            if 3 <= len(ln.strip()) <= 90
        ][:12]

    fields: List[FormFieldExplanation] = []
    current_section = structure.headings[0] if structure.headings else "Extracted Form Section"

    for idx, raw_field in enumerate(raw_candidates[:25]):
        clean_field = re.sub(r"^\d+[\.\)]\s*", "", raw_field).strip(" _:")
        if not clean_field or len(clean_field) < 2:
            continue
        lower = raw_field.lower()
        if "*" in raw_field or "(mandatory)" in lower or "required" in lower:
            mandatory_status = "mandatory"
        elif "(optional)" in lower or "if applicable" in lower:
            mandatory_status = "optional"
        else:
            mandatory_status = "not_specified"

        glossary = _match_glossary(clean_field)
        if glossary:
            simple_en = glossary["tr"]["en"]
            kn_text = glossary["tr"]["kn"]
            sel_text = glossary["tr"].get(lang, simple_en)
            example = glossary["example"]
            instructions = glossary["instructions"]
            common_mistakes = glossary["mistakes"]
            preserved = glossary["term"]
        else:
            simple_en = f'Enter the accurate value requested by the form for "{clean_field}".'
            kn_text = f'"{clean_field}" ಕ್ಷೇತ್ರಕ್ಕೆ ಅರ್ಜಿಯಲ್ಲಿ ಕೇಳಲಾದ ನಿಖರವಾದ ಮಾಹಿತಿಯನ್ನು ನಮೂದಿಸಿ.'
            sel_text = (
                simple_en
                if lang == "en"
                else f'{GENERIC_LANG_PREFIX.get(lang, GENERIC_LANG_PREFIX["en"])} "{clean_field}"'
            )
            example = f"Check your supporting documents for exact details matching '{clean_field}'."
            instructions = f"Read the label '{clean_field}' carefully on the original form before filling."
            common_mistakes = "Leaving mandatory fields blank or entering abbreviations that differ from official IDs."
            preserved = clean_field

        fields.append(
            FormFieldExplanation(
                id=f"field_{idx+1}",
                original_field=clean_field,
                section=current_section,
                simple_explanation=simple_en,
                kannada_explanation=kn_text,
                selected_language_explanation=sel_text,
                selected_language_code=lang,
                example=example,
                mandatory_status=mandatory_status,
                instructions=instructions,
                common_mistakes=common_mistakes,
                source_excerpt=raw_field[:140],
                preserved_term=preserved,
            )
        )

    checklist = _extract_checklist_from_text(req.extracted_text)
    eligibility = _extract_eligibility_from_text(req.extracted_text)
    instructions = structure.instructions or [
        "Verify every extracted field against your original printed or PDF form.",
        "Only attach supporting documents explicitly requested in the form instructions.",
    ]

    form_title = structure.headings[0] if structure.headings else req.filename
    summary = (
        f'Local OCR & rule-based analysis of "{req.filename}": detected {len(fields)} form fields '
        f"and {len(checklist)} document requirement(s) directly from the extracted text. "
        "Configure GEMINI_API_KEY or OPENAI_API_KEY in .env for deep generative AI reasoning."
    )

    return AnalyzeDocumentResponse(
        document_id=req.document_id,
        filename=req.filename,
        form_title=form_title,
        form_category="Uploaded Government / Application Form",
        analysis_mode="local_rule_based",
        target_language=lang,
        summary=summary,
        fields=fields,
        checklist=checklist,
        important_instructions=instructions,
        eligibility_criteria=eligibility,
        official_sources=[],
        disclaimer=DISCLAIMER_TEXT,
    )


async def analyze_document(req: AnalyzeDocumentRequest, settings: Settings) -> AnalyzeDocumentResponse:
    """Analyze extracted document text into field-by-field explanations, checklist, and eligibility."""
    lang = req.target_language
    if req.is_demo:
        return AnalyzeDocumentResponse(
            document_id=req.document_id,
            filename=req.filename,
            form_title=SAMPLE_FORM_TITLE,
            form_category="Scholarship Application (Demo Sample)",
            analysis_mode="demo",
            target_language=lang,
            summary=SAMPLE_TRANSLATIONS["summary"].get(lang, SAMPLE_TRANSLATIONS["summary"]["en"]),
            fields=get_demo_fields(lang),
            checklist=get_demo_checklist(),
            important_instructions=get_demo_instructions(),
            eligibility_criteria=get_demo_eligibility_criteria(),
            official_sources=get_demo_official_sources(),
            disclaimer=DISCLAIMER_TEXT,
        )

    if settings.llm_provider in {"gemini", "openai"}:
        target_lang_name = SUPPORTED_LANGUAGES[lang]["name"]
        system_prompt = (
            "You are FormSense, an accurate government form assistant. "
            "Analyze ONLY the provided extracted form text. "
            "NEVER invent fields, document requirements, eligibility rules, deadlines, or official URLs not stated in the text. "
            "Return valid JSON matching this exact schema:\n"
            "{\n"
            '  "form_title": "string",\n'
            '  "form_category": "string",\n'
            '  "summary": "string in target language",\n'
            '  "fields": [\n'
            "    {\n"
            '      "id": "string",\n'
            '      "original_field": "exact label from text",\n'
            '      "section": "section heading",\n'
            '      "simple_explanation": "clear English explanation",\n'
            '      "kannada_explanation": "accurate Kannada explanation",\n'
            f'      "selected_language_explanation": "accurate explanation in {target_lang_name} preserving key govt terms",\n'
            '      "example": "concrete example",\n'
            '      "mandatory_status": "mandatory | optional | not_specified",\n'
            '      "instructions": "practical instruction",\n'
            '      "common_mistakes": "common mistake to avoid",\n'
            '      "preserved_term": "original govt term"\n'
            "    }\n"
            "  ],\n"
            '  "checklist": [\n'
            '    {"id": "string", "name": "doc name", "requirement_type": "required | optional | unclear", "reason_from_form": "quote/reference from form"}\n'
            "  ],\n"
            '  "important_instructions": ["string"],\n'
            '  "eligibility_criteria": [\n'
            '    {"id": "string", "criterion_name": "string", "stated_rule": "exact rule from text", "simple_explanation": "plain language", "user_field_key": "annual_income | previous_percentage | is_resident_enrolled | has_aadhaar_bank | null"}\n'
            "  ],\n"
            '  "official_sources": [{"title": "string", "url": "url only if present in text", "note": "string"}]\n'
            "}"
        )
        user_prompt = (
            f"Target language: {target_lang_name} ({lang})\n"
            f"Filename: {req.filename}\n\n"
            f"EXTRACTED DOCUMENT TEXT:\n{req.extracted_text[:18000]}"
        )
        try:
            data, provider = await _call_llm_json(
                settings,
                system_prompt,
                user_prompt,
                image_base64=req.image_base64,
                mime_type=req.mime_type,
            )
            if not isinstance(data, dict) or not isinstance(data.get("fields"), list):
                raise GeminiServiceError(
                    "AI response failed JSON schema validation (missing 'fields' list).",
                    status_code=502,
                    error_code="GEMINI_INVALID_JSON",
                )
            fields = [
                FormFieldExplanation(
                    id=(f.get("id") or f"f_{i+1}"),
                    original_field=(f.get("original_field") or f.get("name") or f"Field {i+1}"),
                    section=(f.get("section") or "Form Fields"),
                    simple_explanation=(f.get("simple_explanation") or ""),
                    kannada_explanation=(f.get("kannada_explanation") or ""),
                    selected_language_explanation=(
                        f.get("selected_language_explanation")
                        or f.get("simple_explanation")
                        or ""
                    ),
                    selected_language_code=lang,
                    example=(f.get("example") or ""),
                    mandatory_status=f.get("mandatory_status", "not_specified")
                    if f.get("mandatory_status") in {"mandatory", "optional", "not_specified"}
                    else "not_specified",
                    instructions=(f.get("instructions") or ""),
                    common_mistakes=(f.get("common_mistakes") or ""),
                    preserved_term=f.get("preserved_term"),
                )
                for i, f in enumerate(data.get("fields") or [])
                if isinstance(f, dict)
            ]
            checklist = [
                ChecklistDocumentItem(
                    id=(c.get("id") or f"doc_{i+1}"),
                    name=(c.get("name") or "Document"),
                    requirement_type=c.get("requirement_type", "unclear")
                    if c.get("requirement_type") in {"required", "optional", "unclear"}
                    else "unclear",
                    reason_from_form=(c.get("reason_from_form") or "Referenced in uploaded form."),
                    status="missing",
                )
                for i, c in enumerate(data.get("checklist") or [])
                if isinstance(c, dict)
            ]
            criteria = [
                EligibilityCriterion(
                    id=(cr.get("id") or f"crit_{i+1}"),
                    criterion_name=(cr.get("criterion_name") or f"Criterion {i+1}"),
                    stated_rule=(cr.get("stated_rule") or ""),
                    simple_explanation=(cr.get("simple_explanation") or ""),
                    user_field_key=cr.get("user_field_key"),
                )
                for i, cr in enumerate(data.get("eligibility_criteria") or [])
                if isinstance(cr, dict)
            ]
            sources = [
                OfficialSource(
                    title=(s.get("title") or "Official Source"),
                    url=(s.get("url") or ""),
                    note=(s.get("note") or ""),
                )
                for s in (data.get("official_sources") or [])
                if isinstance(s, dict) and isinstance(s.get("url"), str) and s["url"].startswith("http")
            ]
            return AnalyzeDocumentResponse(
                document_id=req.document_id,
                filename=req.filename,
                form_title=(data.get("form_title") or req.filename),
                form_category=(data.get("form_category") or "Application Form"),
                analysis_mode=provider,  # type: ignore[arg-type]
                target_language=lang,
                summary=(data.get("summary") or "Document analyzed successfully."),
                fields=fields,
                checklist=checklist,
                important_instructions=[
                    str(inst) for inst in (data.get("important_instructions") or []) if inst
                ],
                eligibility_criteria=criteria,
                official_sources=sources,
                disclaimer=DISCLAIMER_TEXT,
            )
        except GeminiServiceError:
            raise
        except Exception as exc:
            raise GeminiServiceError(
                f"Live AI analysis failed: {exc}",
                status_code=502,
                error_code="LLM_ERROR",
            ) from exc

    return _deterministic_analyze_form(req)


async def translate_analysis(req: TranslateRequest, settings: Settings) -> TranslateResponse:
    """Translate field explanations, instructions, and checklist names into target_language."""
    lang = req.target_language

    if req.is_demo:
        demo_map = {item["id"]: item["translations"] for item in SAMPLE_FIELD_DEFS}
        updated_fields: List[FormFieldExplanation] = []
        for f in req.fields:
            tr = demo_map.get(f.id)
            sel = tr.get(lang, f.simple_explanation) if tr else f.simple_explanation
            updated_fields.append(
                f.model_copy(
                    update={
                        "selected_language_explanation": sel,
                        "selected_language_code": lang,
                    }
                )
            )
        summary = SAMPLE_TRANSLATIONS["summary"].get(lang, req.summary)
        return TranslateResponse(
            target_language=lang,
            translation_mode="demo_dictionary",
            summary=summary,
            fields=updated_fields,
            instructions=req.instructions,
            checklist=req.checklist,
        )

    if settings.llm_provider in {"gemini", "openai"}:
        target_name = SUPPORTED_LANGUAGES[lang]["name"]
        system_prompt = (
            f"Translate the form explanations, summary, instructions, and checklist document names into {target_name} ({lang}). "
            "Preserve original government terms (like Aadhaar, IFSC, OBC/SC/ST, DBT, RD Number) in parentheses or inline alongside the translation. "
            "Return JSON: {\"summary\": \"...\", \"field_explanations\": [{\"id\": \"...\", \"text\": \"...\"}], \"instructions\": [\"...\"], \"checklist_names\": [{\"id\": \"...\", \"name\": \"...\"}]}"
        )
        payload = {
            "summary": req.summary,
            "fields": [{"id": f.id, "original_field": f.original_field, "explanation": f.simple_explanation} for f in req.fields],
            "instructions": req.instructions,
            "checklist": [{"id": c.id, "name": c.name} for c in req.checklist],
        }
        try:
            data, provider = await _call_llm_json(settings, system_prompt, json.dumps(payload, ensure_ascii=False))
            tr_map = {item["id"]: item["text"] for item in data.get("field_explanations", []) if "id" in item}
            chk_map = {item["id"]: item["name"] for item in data.get("checklist_names", []) if "id" in item}
            updated_fields = [
                f.model_copy(
                    update={
                        "selected_language_explanation": tr_map.get(f.id, f.simple_explanation),
                        "selected_language_code": lang,
                    }
                )
                for f in req.fields
            ]
            updated_checklist = [
                c.model_copy(update={"translated_name": chk_map.get(c.id)})
                for c in req.checklist
            ]
            return TranslateResponse(
                target_language=lang,
                translation_mode=provider,  # type: ignore[arg-type]
                summary=data.get("summary") or req.summary,
                fields=updated_fields,
                instructions=data.get("instructions") or req.instructions,
                checklist=updated_checklist,
            )
        except GeminiServiceError:
            raise
        except Exception as exc:
            raise GeminiServiceError(
                f"Live AI translation failed: {exc}",
                status_code=502,
                error_code="LLM_TRANSLATE_ERROR",
            ) from exc

    # Glossary fallback for local/no-key mode
    updated_fields = []
    for f in req.fields:
        glossary = _match_glossary(f.original_field)
        if lang == "en":
            sel = f.simple_explanation
        elif lang == "kn" and f.kannada_explanation:
            sel = f.kannada_explanation
        elif glossary and lang in glossary["tr"]:
            sel = glossary["tr"][lang]
        else:
            sel = f'{GENERIC_LANG_PREFIX.get(lang, "")} "{f.original_field}" — ({f.simple_explanation})'
        updated_fields.append(
            f.model_copy(
                update={
                    "selected_language_explanation": sel,
                    "selected_language_code": lang,
                }
            )
        )

    return TranslateResponse(
        target_language=lang,
        translation_mode="glossary_fallback",
        summary=req.summary,
        fields=updated_fields,
        instructions=req.instructions,
        checklist=req.checklist,
    )


def evaluate_eligibility(req: EligibilityCheckRequest) -> EligibilityCheckResponse:
    """Compare applicant inputs with stated or demo eligibility criteria without guaranteeing approval."""
    criteria = req.criteria or (get_demo_eligibility_criteria() if req.is_demo else [])
    profile = req.applicant_profile or {}
    evaluations: List[CriterionEvaluation] = []
    missing_info: List[str] = []

    if not criteria:
        return EligibilityCheckResponse(
            overall_status="not_enough_info",
            overall_label="Not enough information",
            summary=(
                "No explicit numeric or rule-based eligibility criteria were detected in the uploaded form text. "
                "Please check the official scheme notification or portal for published eligibility rules."
            ),
            missing_information=["Published eligibility rules for this specific uploaded document"],
            evaluations=[],
            official_sources=get_demo_official_sources() if req.is_demo else [],
            disclaimer=DISCLAIMER_TEXT,
        )

    for c in criteria:
        key = c.user_field_key
        rule_lower = c.stated_rule.lower()
        status: str = "not_enough_info"
        explanation = "Information not provided yet."

        if key == "annual_income":
            raw_val = profile.get("annual_income")
            if raw_val in (None, ""):
                missing_info.append("Annual Family Income (INR)")
                status = "not_enough_info"
                explanation = "Enter your family's annual income from your Income Certificate to check this requirement."
            else:
                try:
                    income = float(str(raw_val).replace(",", "").strip())
                    # Detect ceiling from rule text or default to 250000 for demo
                    ceiling = 250000.0
                    if "2,50,000" in c.stated_rule or "2.5" in rule_lower:
                        ceiling = 250000.0
                    elif match := re.search(r"(\d[\d,]{4,})", c.stated_rule):
                        ceiling = float(match.group(1).replace(",", ""))
                    if income <= ceiling:
                        status = "eligible_based_on_info"
                        explanation = f"Entered income (INR {int(income):,}) is within the stated ceiling of INR {int(ceiling):,}."
                    else:
                        status = "appears_not_met"
                        explanation = f"Entered income (INR {int(income):,}) exceeds the stated limit of INR {int(ceiling):,}."
                except ValueError:
                    missing_info.append("Valid numeric Annual Family Income")
                    status = "not_enough_info"
                    explanation = "Please enter a valid numeric income amount."

        elif key == "previous_percentage":
            raw_val = profile.get("previous_percentage")
            if raw_val in (None, ""):
                missing_info.append("Previous Qualifying Exam Percentage (%)")
                status = "not_enough_info"
                explanation = "Enter your aggregate percentage from your latest marksheet."
            else:
                try:
                    pct = float(str(raw_val).replace("%", "").strip())
                    min_pct = 50.0
                    if match := re.search(r"(\d{2}(?:\.\d+)?)\s*%", c.stated_rule):
                        min_pct = float(match.group(1))
                    if pct >= min_pct:
                        status = "eligible_based_on_info"
                        explanation = f"Entered marks ({pct}%) meet or exceed the stated minimum ({min_pct}%)."
                    else:
                        status = "appears_not_met"
                        explanation = f"Entered marks ({pct}%) are below the stated minimum ({min_pct}%)."
                except ValueError:
                    missing_info.append("Valid numeric Exam Percentage")
                    status = "not_enough_info"
                    explanation = "Please enter a valid percentage value."

        elif key == "is_resident_enrolled":
            val = profile.get("is_resident_enrolled")
            if val in (None, "", "unknown"):
                missing_info.append("State Residency & Post-Matric Course Enrollment")
                status = "not_enough_info"
                explanation = "Confirm whether you reside in the state and are enrolled in a recognized institution."
            elif val in (True, "yes", "Yes", "true"):
                status = "eligible_based_on_info"
                explanation = "You indicated that you satisfy state residency and recognized course enrollment."
            else:
                status = "appears_not_met"
                explanation = "This stated criterion requires state residency and enrollment in a recognized course."

        elif key == "has_aadhaar_bank":
            val = profile.get("has_aadhaar_bank")
            if val in (None, "", "unknown"):
                missing_info.append("Active Aadhaar-Seeded Bank Account")
                status = "not_enough_info"
                explanation = "Confirm whether you hold an active Aadhaar-seeded individual bank account."
            elif val in (True, "yes", "Yes", "true"):
                status = "eligible_based_on_info"
                explanation = "You confirmed holding an active Aadhaar-seeded bank account for DBT."
            else:
                status = "potentially_eligible"
                explanation = "You may still qualify if you complete Aadhaar seeding on your bank account before applying."

        else:
            custom_map = profile.get("custom_answers", {})
            ans = custom_map.get(c.id)
            if ans == "yes":
                status = "eligible_based_on_info"
                explanation = "Confirmed based on your response."
            elif ans == "no":
                status = "appears_not_met"
                explanation = "Marked as not met based on your response."
            else:
                missing_info.append(c.criterion_name)
                status = "not_enough_info"
                explanation = "Please review this stated criterion and indicate whether it applies to you."

        evaluations.append(
            CriterionEvaluation(
                id=c.id,
                criterion_name=c.criterion_name,
                stated_rule=c.stated_rule,
                simple_explanation=c.simple_explanation,
                status=status,  # type: ignore[arg-type]
                explanation=explanation,
            )
        )

    statuses = {e.status for e in evaluations}
    if "appears_not_met" in statuses:
        overall = "appears_not_met"
        label = "Appears not to meet a stated requirement"
        summary = "One or more entered details appear not to meet a stated requirement. Review the highlighted item(s) and verify with the official scheme notification."
    elif statuses == {"eligible_based_on_info"}:
        overall = "eligible_based_on_info"
        label = "Eligible based on provided information"
        summary = "Based on the details you entered, the stated criteria appear satisfied. Final verification always rests with the official authority."
    elif "not_enough_info" in statuses and "eligible_based_on_info" not in statuses:
        overall = "not_enough_info"
        label = "Not enough information"
        summary = "Please fill in the requested details above so FormSense can compare them against the stated criteria."
    else:
        overall = "potentially_eligible"
        label = "Potentially eligible"
        summary = "Some criteria appear satisfied while additional information or bank/document preparation is needed."

    return EligibilityCheckResponse(
        overall_status=overall,  # type: ignore[arg-type]
        overall_label=label,
        summary=summary,
        missing_information=missing_info,
        evaluations=evaluations,
        official_sources=get_demo_official_sources() if req.is_demo else [],
        disclaimer=DISCLAIMER_TEXT,
    )


async def answer_chat_question(req: ChatRequest, settings: Settings) -> ChatResponse:
    """FormSense Assistant: grounded strictly in the active uploaded document."""
    q = req.question.strip()
    q_lower = q.lower()

    # Respect user asking explicitly for Kannada in chat
    effective_lang: LanguageCode = req.target_language
    if "kannada" in q_lower or "ಕನ್ನಡ" in q_lower:
        effective_lang = "kn"
    elif "hindi" in q_lower:
        effective_lang = "hi"
    elif "tamil" in q_lower:
        effective_lang = "ta"

    if settings.llm_provider in {"gemini", "openai"}:
        lang_name = SUPPORTED_LANGUAGES[effective_lang]["name"]
        system_prompt = (
            "You are FormSense Assistant, a helpful, honest government form guide. "
            f"Answer strictly using the currently uploaded document '{req.filename}' provided below. "
            f"Respond clearly in {lang_name}. Preserve important official terms (like Aadhaar, IFSC, DBT, Income Certificate) in English alongside the translation if helpful. "
            "If the document does not specify something (such as a deadline or unmentioned rule), state clearly that it is not specified in the uploaded document—never fabricate rules or guarantees.\n"
            'Return JSON: {"answer": "string", "grounded_references": ["short field/section citations"]}'
        )
        context = {
            "filename": req.filename,
            "fields": [
                {
                    "field": f.original_field,
                    "mandatory": f.mandatory_status,
                    "explanation": f.simple_explanation,
                    "kannada": f.kannada_explanation,
                    "instructions": f.instructions,
                }
                for f in req.fields[:20]
            ],
            "checklist": [
                {"name": c.name, "type": c.requirement_type, "reason": c.reason_from_form}
                for c in req.checklist
            ],
            "extracted_text_excerpt": req.extracted_text[:8000],
            "question": q,
        }
        try:
            data, provider = await _call_llm_json(settings, system_prompt, json.dumps(context, ensure_ascii=False))
            return ChatResponse(
                answer=data.get("answer", "I reviewed your form, please clarify your question."),
                mode=provider,  # type: ignore[arg-type]
                target_language=effective_lang,
                grounded_references=data.get("grounded_references", [])[:5],
            )
        except GeminiServiceError:
            raise
        except Exception as exc:
            raise GeminiServiceError(
                f"Live AI assistant failed: {exc}",
                status_code=502,
                error_code="LLM_CHAT_ERROR",
            ) from exc

    # Grounded local/demo Q&A over the actual uploaded document
    refs: List[str] = []
    answer_parts: List[str] = []

    if any(kw in q_lower for kw in ["which document", "documents do i need", "checklist", "attach", "missing", "certificate"]):
        if req.checklist:
            req_docs = [c.name for c in req.checklist if c.requirement_type == "required"]
            opt_docs = [c.name for c in req.checklist if c.requirement_type == "optional"]
            unc_docs = [c.name for c in req.checklist if c.requirement_type == "unclear"]
            if effective_lang == "kn":
                answer_parts.append(
                    f'"{req.filename}" ಅರ್ಜಿಯ ಸೂಚನೆಗಳ ಪ್ರಕಾರ ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು:\n'
                    + ("• ಕಡ್ಡಾಯ: " + ", ".join(req_docs) + "\n" if req_docs else "")
                    + ("• ಅನ್ವಯಿಸಿದರೆ ಮಾತ್ರ (Optional): " + ", ".join(opt_docs) + "\n" if opt_docs else "")
                    + ("• ಷರತ್ತುಬದ್ಧ (Conditional): " + ", ".join(unc_docs) if unc_docs else "")
                )
            else:
                answer_parts.append(
                    f'Based on the instructions extracted from "{req.filename}":\n'
                    + (f"• Required: {', '.join(req_docs)}\n" if req_docs else "")
                    + (f"• Optional / Only if applicable: {', '.join(opt_docs)}\n" if opt_docs else "")
                    + (f"• Conditional / Unclear: {', '.join(unc_docs)}" if unc_docs else "")
                )
            refs.extend([c.name for c in req.checklist[:4]])
        else:
            answer_parts.append(
                f'No explicit attachment checklist was detected inside the extracted text of "{req.filename}". '
                "Please review the form instructions panel to confirm if attachments are listed on another page."
            )

    elif "income certificate" in q_lower:
        answer_parts.append(
            "An Income Certificate is an official certificate issued by the revenue/tehsildar/tahsildar office confirming your family's total annual income from all sources. "
            if effective_lang != "kn"
            else "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ (Income Certificate) ಎಂದರೆ ನಿಮ್ಮ ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಒಟ್ಟು ಆದಾಯವನ್ನು ದೃಢೀಕರಿಸುವ ಸರ್ಕಾರಿ ಕಂದಾಯ ಇಲಾಖೆ ನೀಡುವ ಅಧಿಕೃತ ದಾಖಲೆ. "
        )
        income_fields = [f for f in req.fields if "income" in f.original_field.lower()]
        for f in income_fields[:2]:
            refs.append(f.original_field)
            exp = f.kannada_explanation if effective_lang == "kn" else f.selected_language_explanation
            answer_parts.append(f"\nIn this form ({f.original_field}): {exp} — Example: {f.example}")

    else:
        # Score fields by keyword overlap with user's question
        q_tokens = {w for w in re.findall(r"[a-z0-9]+", q_lower) if len(w) > 2}
        scored: List[Tuple[int, FormFieldExplanation]] = []
        for f in req.fields:
            hay = f"{f.original_field} {f.simple_explanation} {f.instructions}".lower()
            score = sum(1 for tok in q_tokens if tok in hay)
            if score > 0:
                scored.append((score, f))
        scored.sort(key=lambda pair: pair[0], reverse=True)

        if scored:
            top = [f for _, f in scored[:3]]
            for f in top:
                refs.append(f.original_field)
                exp = (
                    f.kannada_explanation
                    if effective_lang == "kn"
                    else f.selected_language_explanation or f.simple_explanation
                )
                answer_parts.append(
                    f"• **{f.original_field}** ({f.mandatory_status.replace('_', ' ')}): {exp}\n"
                    f"  Example: {f.example}\n"
                    f"  Tip: {f.instructions}"
                )
        else:
            # Search raw extracted lines
            matching_lines = [
                ln.strip()
                for ln in req.extracted_text.splitlines()
                if any(tok in ln.lower() for tok in q_tokens)
            ][:4]
            if matching_lines:
                answer_parts.append(
                    "Here is what your uploaded document states related to your question:\n"
                    + "\n".join(f"• {ln}" for ln in matching_lines)
                )
                refs.append("Extracted Document Text")
            elif req.fields:
                sample_names = ", ".join(f.original_field for f in req.fields[:5])
                if effective_lang == "kn":
                    answer_parts.append(
                        f'"{req.filename}" ದಾಖಲೆಯಲ್ಲಿ ಪ್ರಮುಖ ಕ್ಷೇತ್ರಗಳು: {sample_names}. '
                        "ನಿರ್ದಿಷ್ಟ ಕ್ಷೇತ್ರದ ಹೆಸರನ್ನು ಕೇಳಿ (ಉದಾಹರಣೆಗೆ: Annual Family Income ಅಥವಾ IFSC Code)."
                    )
                else:
                    answer_parts.append(
                        f'I analyzed "{req.filename}" ({len(req.fields)} fields detected, e.g., {sample_names}). '
                        "Ask about any specific field name, required documents, or Kannada explanation and I will quote the exact guidance from your form."
                    )
                refs.append(req.filename)

    return ChatResponse(
        answer="\n\n".join(answer_parts).strip(),
        mode="demo" if req.is_demo else "grounded_local",
        target_language=effective_lang,
        grounded_references=refs,
    )


async def explain_single_field(req: ExplainFieldRequest, settings: Settings) -> ExplainFieldResponse:
    """Explain an individual form field in plain English, Kannada, and selected language."""
    lang = req.target_language
    lang_name = SUPPORTED_LANGUAGES[lang]["name"]

    if settings.llm_provider in {"gemini", "openai"} and not req.is_demo:
        system_prompt = (
            "You are FormSense. Explain this individual form field clearly based only on the supplied form context. "
            "Never invent unstated rules. Return JSON:\n"
            '{"field_name": "...", "simple_explanation": "...", "kannada_explanation": "...", '
            f'"selected_language_explanation": "in {lang_name}", "example": "...", '
            '"mandatory": "mandatory | optional | unknown", "instructions": "...", "common_mistakes": "...", "preserved_term": "..."}'
        )
        user_prompt = f"Field: {req.field_name}\nTarget language: {lang_name}\nContext:\n{req.document_context[:6000]}"
        data, provider = await _call_llm_json(settings, system_prompt, user_prompt)
        if not data.get("simple_explanation") or not data.get("kannada_explanation"):
            raise GeminiServiceError(
                "AI field explanation response missing required fields.",
                status_code=502,
                error_code="GEMINI_INVALID_JSON",
            )
        mand = str(data.get("mandatory", "unknown")).lower()
        return ExplainFieldResponse(
            field_name=data.get("field_name") or req.field_name,
            simple_explanation=data["simple_explanation"],
            kannada_explanation=data["kannada_explanation"],
            selected_language_explanation=data.get("selected_language_explanation")
            or data["kannada_explanation"],
            example=data.get("example") or "Refer to your supporting documents.",
            mandatory=mand if mand in {"mandatory", "optional", "unknown"} else "unknown",  # type: ignore[arg-type]
            instructions=data.get("instructions") or "Refer to the application instructions.",
            common_mistakes=data.get("common_mistakes") or "Check spelling against official ID.",
            preserved_term=data.get("preserved_term"),
            mode=provider,
        )

    glossary = _match_glossary(req.field_name)
    if glossary:
        return ExplainFieldResponse(
            field_name=req.field_name,
            simple_explanation=glossary["tr"]["en"],
            kannada_explanation=glossary["tr"]["kn"],
            selected_language_explanation=glossary["tr"].get(lang, glossary["tr"]["en"]),
            example=glossary["example"],
            mandatory="unknown",
            instructions=glossary["instructions"],
            common_mistakes=glossary["mistakes"],
            preserved_term=glossary["term"],
            mode="demo" if req.is_demo else "local_rule_based",
        )

    return ExplainFieldResponse(
        field_name=req.field_name,
        simple_explanation=f'Enter the requested information for "{req.field_name}" as shown on the form.',
        kannada_explanation=f'"{req.field_name}" ಕ್ಷೇತ್ರಕ್ಕೆ ಅರ್ಜಿಯಲ್ಲಿ ಕೇಳಲಾದ ಮಾಹಿತಿಯನ್ನು ನಮೂದಿಸಿ.',
        selected_language_explanation=f'Enter the requested information for "{req.field_name}".',
        example="Refer to the official supporting document for this section.",
        mandatory="unknown",
        instructions="Refer to the application instructions.",
        common_mistakes="Avoid leaving required fields blank or using abbreviations.",
        preserved_term=req.field_name,
        mode="demo" if req.is_demo else "local_rule_based",
    )
