import io
from typing import Dict, List

from PIL import Image, ImageDraw, ImageFont

from .models import (
    ChecklistDocumentItem,
    EligibilityCriterion,
    FormFieldExplanation,
    LanguageCode,
    OfficialSource,
)

SAMPLE_FORM_TEXT = """GOVERNMENT SCHOLARSHIP PORTAL (ILLUSTRATIVE DEMO SAMPLE)
STATE POST-MATRIC MERIT-CUM-MEANS SCHOLARSHIP APPLICATION FORM (SAMPLE)

INSTRUCTIONS TO APPLICANTS (READ CAREFULLY):
1. Fill all fields marked with * (Mandatory) in BLOCK LETTERS or as printed on your Aadhaar card.
2. Attach self-attested copies of Aadhaar Card, Valid Annual Family Income Certificate, Previous Academic Year Marksheet, Bank Passbook First Page (Aadhaar-seeded), and Passport-Size Photograph.
3. Attach Caste / Category Certificate ONLY if applying under SC / ST / OBC / EWS reserved category.
4. Domicile / Residence Certificate is required only if your Aadhaar address is outside the state.
5. Incomplete applications or mismatched bank IFSC details may result in rejection.

SECTION A: APPLICANT IDENTITY & ACADEMIC DETAILS
1. Applicant Full Name (as per Aadhaar)* : ______________________________________
2. Aadhaar Number / Virtual ID* : ______________________________________________
3. Date of Birth (DD/MM/YYYY)* : _______________________________________________
4. Social Category (General / OBC / SC / ST / EWS)* : [ ] General [ ] OBC [ ] SC [ ] ST [ ] EWS
5. Caste Certificate Number (if applicable) : _____________________________________
6. Current Institution Name & AISHE/DISE Code* : _________________________________
7. Previous Qualifying Exam Percentage (%)* : _____________________________________

SECTION B: FAMILY INCOME & BANKING DETAILS
8. Annual Family Income (in INR)* : _____________________________________________
9. Income Certificate RD / Reference Number* : ___________________________________
10. Bank Account Number (Applicant's Own Account)* : _____________________________
11. Bank IFSC Code* : ___________________________________________________________
12. Hostel / Day Scholar Status (Optional) : [ ] Hosteller  [ ] Day Scholar

PUBLISHED SAMPLE ELIGIBILITY CRITERIA (DEMO REFERENCE):
- Applicant must be a resident / domicile student enrolled in a recognized post-matric course.
- Annual family income from all sources must not exceed Rs. 2,50,000 (INR 2.5 Lakhs) as per valid Income Certificate.
- Minimum 50% aggregate marks in the previous qualifying examination.
- Applicant must hold an active Aadhaar-seeded individual bank account for DBT disbursement.
"""

SAMPLE_FORM_TITLE = "State Post-Matric Merit-cum-Means Scholarship Form (Demo Sample)"

SAMPLE_TRANSLATIONS: Dict[str, Dict[str, str]] = {
    "summary": {
        "en": "Illustrative Demo Analysis: This sample State Post-Matric Merit-cum-Means Scholarship form collects your Aadhaar identity, academic performance, family income, and bank DBT details. Fields marked * are mandatory, while Caste and Residence certificates apply only in specific cases.",
        "kn": "ಮಾದರಿ ಡೆಮೊ ವಿಶ್ಲೇಷಣೆ: ಈ ಮಾದರಿ ರಾಜ್ಯ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ಮೆರಿಟ್-ಕಮ್-ಮೀನ್ಸ್ ವಿದ್ಯಾರ್ಥಿವೇತನ ಅರ್ಜಿಯು ನಿಮ್ಮ ಆಧಾರ್ ಗುರುತು, ಶೈಕ್ಷಣಿಕ ಅಂಕಗಳು, ಕುಟುಂಬದ ಆದಾಯ ಮತ್ತು ಬ್ಯಾಂಕ್ DBT ವಿವರಗಳನ್ನು ಸಂಗ್ರಹಿಸುತ್ತದೆ. * ಗುರುತಿಸಿದ ಕ್ಷೇತ್ರಗಳು ಕಡ್ಡಾಯವಾಗಿವೆ.",
        "hi": "नमूना डेमो विश्लेषण: यह राज्य पोस्ट-मैट्रिक छात्रवृत्ति आवेदन फॉर्म आपकी आधार पहचान, शैक्षणिक अंक, पारिवारिक आय और बैंक DBT विवरण एकत्र करता है। * चिह्नित फ़ील्ड अनिवार्य हैं।",
        "ta": "மாதிரி டெமோ பகுப்பாய்வு: இந்த மாநில போஸ்ட்-மெட்ரிக் கல்வி உதவித்தொகை விண்ணப்பம் உங்கள் ஆதார் அடையாளம், கல்வி மதிப்பெண்கள், குடும்ப வருமானம் மற்றும் வங்கி DBT விவரங்களைச் சேகரிக்கிறது. * குறியிட்ட புலங்கள் கட்டாயமானவை.",
        "te": "నమూనా డెమో విశ్లేషణ: ఈ రాష్ట్ర పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్ దరఖాస్తు మీ ఆధార్ గుర్తింపు, విద్యా మార్కులు, కుటుంబ ఆదాయం మరియు బ్యాంక్ DBT వివరాలను సేకరిస్తుంది. * గుర్తు ఉన్నవి తప్పనిసరి.",
        "ml": "സാമ്പിൾ ഡെമോ വിശകലനം: ഈ പോസ്റ്റ്-മെട്രിക് സ്കോളർഷിപ്പ് അപേക്ഷ നിങ്ങളുടെ ആധാർ വിവരങ്ങൾ, പഠന മാർക്കുകൾ, കുടുംബ വരുമാനം, ബാങ്ക് DBT വിവരങ്ങൾ എന്നിവ ശേഖരിക്കുന്നു. * അടയാളപ്പെടുത്തിയവ നിർബന്ധമാണ്.",
        "mr": "नमुना डेमो विश्लेषण: हा राज्य पोस्ट-मॅट्रिक शिष्यवृत्ती अर्ज तुमची आधार ओळख, शैक्षणिक गुण, कौटुंबिक उत्पन्न आणि बँक DBT तपशील गोळा करतो. * चिन्हांकित रकाने अनिवार्य आहेत.",
        "bn": "নমুনা ডেমো বিশ্লেষণ: এই পোস্ট-ম্যাট্রিক স্কলারশিপ ফর্মটি আপনার আধার পরিচয়, শিক্ষাগত নম্বর, পারিবারিক আয় এবং ব্যাংক DBT তথ্য সংগ্রহ করে। * চিহ্নিত ঘরগুলি বাধ্যতামূলক।",
        "gu": "નમૂના ડેમો વિશ્લેષણ: આ પોસ્ટ-મેટ્રિક શિષ્યવૃત્તિ ફોર્મ તમારી આધાર ઓળખ, શૈક્ષણિક ગુણ, કુટુંબની આવક અને બેંક DBT વિગતો એકત્રિત કરે છે. * ચિહ્નિત ક્ષેત્રો ફરજિયાત છે.",
    }
}

SAMPLE_FIELD_DEFS: List[Dict] = [
    {
        "id": "f_name",
        "original_field": "Applicant Full Name (as per Aadhaar)*",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "mandatory",
        "example": "Rohan Kumar S (matching exact spelling and initials on Aadhaar)",
        "preserved_term": "Aadhaar",
        "source_excerpt": "1. Applicant Full Name (as per Aadhaar)*",
        "instructions": "Write your full name in CAPITAL letters exactly as printed on your Aadhaar card.",
        "common_mistakes": "Using a nickname, expanding initials differently from Aadhaar, or reversing first/last name order.",
        "translations": {
            "en": "Enter your complete legal name exactly as it appears on your Aadhaar card.",
            "kn": "ನಿಮ್ಮ ಆಧಾರ್ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವಂತೆಯೇ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಿಖರವಾಗಿ ನಮೂದಿಸಿ.",
            "hi": "अपना पूरा नाम बिल्कुल वैसे ही लिखें जैसा आपके आधार कार्ड पर छपा है।",
            "ta": "உங்கள் ஆதார் அட்டையில் உள்ளவாறே உங்கள் முழுப் பெயரைச் சரியாக உள்ளிடவும்.",
            "te": "మీ ఆధార్ కార్డులో ఉన్న విధంగానే మీ పూర్తి పేరును సరిగ్గా నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ ആധാർ കാർഡിൽ ഉള്ളതുപോലെ തന്നെ മുഴുവൻ പേരും കൃത്യമായി നൽകുക.",
            "mr": "तुमचे पूर्ण नाव तुमच्या आधार कार्डावर जसे आहे तसेच अचूक लिहा.",
            "bn": "আপনার আধার কার্ডে ঠিক যেভাবে লেখা আছে, সেইভাবেই আপনার পুরো নাম লিখুন।",
            "gu": "તમારા આધાર કાર્ડમાં જેવું લખેલું છે તેવું જ તમારું પૂરું નામ અહીં લખો.",
        },
    },
    {
        "id": "f_aadhaar",
        "original_field": "Aadhaar Number / Virtual ID*",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "mandatory",
        "example": "12-digit Aadhaar (e.g., 4321 8765 9012) or 16-digit VID",
        "preserved_term": "Aadhaar / VID",
        "source_excerpt": "2. Aadhaar Number / Virtual ID*",
        "instructions": "Enter your 12-digit Aadhaar number or 16-digit Virtual ID without typos.",
        "common_mistakes": "Entering a parent's Aadhaar number instead of the student's Aadhaar, or missing digits.",
        "translations": {
            "en": "Provide your 12-digit Aadhaar identity number or 16-digit Virtual ID for identity verification.",
            "kn": "ಗುರುತು ಪರಿಶೀಲನೆಗಾಗಿ ನಿಮ್ಮ 12-ಅಂಕಿಯ ಆಧಾರ್ ಸಂಖ್ಯೆ ಅಥವಾ 16-ಅಂಕಿಯ ವರ್ಚುವಲ್ ಐಡಿ (VID) ನಮೂದಿಸಿ.",
            "hi": "पहचान सत्यापन के लिए अपना 12-अंकीय आधार नंबर या 16-अंकीय वर्चुअल आईडी (VID) दर्ज करें।",
            "ta": "அடையாள சரிபார்ப்பிற்கு உங்கள் 12 இலக்க ஆதார் எண் அல்லது 16 இலக்க மெய்நிகர் அடையாள எண்ணை (VID) உள்ளிடவும்.",
            "te": "గుర్తింపు ధృవీకరణ కోసం మీ 12-అంకెల ఆధార్ నంబర్ లేదా 16-అంకెల వర్చువల్ ఐడి (VID) నమోదు చేయండి.",
            "ml": "തിരിച്ചറിയൽ പരിശോധനയ്ക്കായി നിങ്ങളുടെ 12 അക്ക ആധാർ നമ്പർ അല്ലെങ്കിൽ 16 അക്ക വിർച്വൽ ഐഡി (VID) നൽകുക.",
            "mr": "ओळख पडताळणीसाठी तुमचा 12 अंकी आधार क्रमांक किंवा 16 अंकी व्हर्च्युअल आयडी (VID) टाका.",
            "bn": "পরিচয় যাচাইয়ের জন্য আপনার ১২-অঙ্কের আধার নম্বর বা ১৬-অঙ্কের ভার্চুয়াল আইডি (VID) লিখুন।",
            "gu": "ઓળખ ચકાસણી માટે તમારો 12-અંકનો આધાર નંબર અથવા 16-અંકનો વર્ચ્યુઅલ ID (VID) દાખલ કરો.",
        },
    },
    {
        "id": "f_dob",
        "original_field": "Date of Birth (DD/MM/YYYY)*",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "mandatory",
        "example": "14/08/2005",
        "preserved_term": "DD/MM/YYYY",
        "source_excerpt": "3. Date of Birth (DD/MM/YYYY)*",
        "instructions": "Write Day first, then Month, then 4-digit Year matching Aadhaar and school records.",
        "common_mistakes": "Using MM/DD/YYYY format (swapping month and day) or writing the current year.",
        "translations": {
            "en": "Enter your birth date in Day/Month/Year format matching your Aadhaar and SSLC marksheet.",
            "kn": "ನಿಮ್ಮ ಆಧಾರ್ ಮತ್ತು ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಅಂಕಪಟ್ಟಿಗೆ ಹೊಂದಿಕೆಯಾಗುವಂತೆ ದಿನ/ತಿಂಗಳು/ವರ್ಷ ರೂಪದಲ್ಲಿ ಹುಟ್ಟಿದ ದಿನಾಂಕವನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपने आधार और अंकतालिका के अनुसार दिन/माह/वर्ष (DD/MM/YYYY) प्रारूप में जन्मतिथि लिखें।",
            "ta": "உங்கள் ஆதார் மற்றும் மதிப்பெண் சான்றிதழின்படி நாள்/மாதம்/ஆண்டு வடிவத்தில் பிறந்த தேதியை உள்ளிடவும்.",
            "te": "మీ ఆధార్ మరియు మార్కుల జాబితా ప్రకారం తేదీ/నెల/సంవత్సరం ఆకృతిలో పుట్టిన తేదీని నమోదు చేయండి.",
            "ml": "ആധാറിലും മാർക്ക് ലിസ്റ്റിലുമുള്ളത് പോലെ ദിവസം/മാസം/വർഷം രീതിയിൽ ജനനത്തീയതി നൽകുക.",
            "mr": "आधार आणि गुणपत्रिकेनुसार दिवस/महिना/वर्ष (DD/MM/YYYY) स्वरूपात जन्मतारीख लिहा.",
            "bn": "আধার ও মার্কশিট অনুযায়ী দিন/মাস/বছর (DD/MM/YYYY) ফরম্যাটে জন্মতারিখ লিখুন।",
            "gu": "આધાર અને માર્કશીટ મુજબ દિવસ/મહિનો/વર્ષ (DD/MM/YYYY) સ્વરૂપમાં જન્મ તારીખ લખો.",
        },
    },
    {
        "id": "f_category",
        "original_field": "Social Category (General / OBC / SC / ST / EWS)*",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "mandatory",
        "example": "Tick [X] OBC (only if you hold a valid category certificate)",
        "preserved_term": "General / OBC / SC / ST / EWS",
        "source_excerpt": "4. Social Category (General / OBC / SC / ST / EWS)*",
        "instructions": "Tick one category box. If selecting OBC, SC, ST, or EWS, keep your certificate ready.",
        "common_mistakes": "Selecting a reserved category without holding an official caste/EWS certificate.",
        "translations": {
            "en": "Select your official social category (General, OBC, SC, ST, or EWS) as recognized by government records.",
            "kn": "ಸರ್ಕಾರಿ ದಾಖಲೆಗಳ ಪ್ರಕಾರ ನಿಮ್ಮ ಅಧಿಕೃತ ಸಾಮಾಜಿಕ ವರ್ಗವನ್ನು (General, OBC, SC, ST, ಅಥವಾ EWS) ಆಯ್ಕೆಮಾಡಿ.",
            "hi": "सरकारी रिकॉर्ड के अनुसार अपनी आधिकारिक सामाजिक श्रेणी (General, OBC, SC, ST, या EWS) चुनें।",
            "ta": "அரசு ஆவணங்களின்படி உங்கள் அதிகாரப்பூர்வ சமூகப் பிரிவை (General, OBC, SC, ST, EWS) தேர்ந்தெடுக்கவும்.",
            "te": "ప్రభుత్వ రికార్డుల ప్రకారం మీ అధికారిక సామాజిక వర్గాన్ని (General, OBC, SC, ST, EWS) ఎంచుకోండి.",
            "ml": "സർക്കാർ രേഖകൾ പ്രകാരം നിങ്ങളുടെ ഔദ്യോഗിക വിഭാഗം (General, OBC, SC, ST, EWS) തിരഞ്ഞെടുക്കുക.",
            "mr": "सरकारी नोंदींनुसार तुमचा अधिकृत प्रवर्ग (General, OBC, SC, ST, किंवा EWS) निवडा.",
            "bn": "সরকারি নথি অনুযায়ী আপনার সঠিক সামাজিক বিভাগ (General, OBC, SC, ST, বা EWS) নির্বাচন করুন।",
            "gu": "સરકારી રેકોર્ડ મુજબ તમારી સત્તાવાર સામાજિક શ્રેણી (General, OBC, SC, ST, કે EWS) પસંદ કરો.",
        },
    },
    {
        "id": "f_caste_cert",
        "original_field": "Caste Certificate Number (if applicable)",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "optional",
        "example": "RD0038123456789 (Required only for SC/ST/OBC/EWS applicants)",
        "preserved_term": "Caste Certificate RD Number",
        "source_excerpt": "5. Caste Certificate Number (if applicable)",
        "instructions": "Leave blank if applying under General category; otherwise enter the certificate reference number.",
        "common_mistakes": "Entering an expired certificate number or father's certificate number instead of applicant's.",
        "translations": {
            "en": "Enter your official Caste/Category Certificate number only if you are applying under a reserved category.",
            "kn": "ನೀವು ಮೀಸಲಾತಿ ವರ್ಗದ ಅಡಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸುತ್ತಿದ್ದರೆ ಮಾತ್ರ ನಿಮ್ಮ ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
            "hi": "यदि आप आरक्षित श्रेणी में आवेदन कर रहे हैं, तभी अपना वैध जाति प्रमाण पत्र नंबर दर्ज करें।",
            "ta": "இடஒதுக்கீடு பிரிவில் விண்ணப்பித்தால் மட்டுமே உங்கள் சாதிச் சான்றிதழ் எண்ணை உள்ளிடவும்.",
            "te": "మీరు రిజర్వ్డ్ కేటగిరీ కింద దరఖాస్తు చేస్తే మాత్రమే మీ కుల ధృవీకరణ పత్రం నంబర్ నమోదు చేయండి.",
            "ml": "സംവരണ വിഭാഗത്തിൽ അപേക്ഷിക്കുന്നുണ്ടെങ്കിൽ മാത്രം നിങ്ങളുടെ ജാതി സർട്ടിഫിക്കറ്റ് നമ്പർ നൽകുക.",
            "mr": "आरक्षित प्रवर्गातून अर्ज करत असल्यास फक्त तुमचा जात प्रमाणपत्र क्रमांक लिहा.",
            "bn": "শুধুমাত্র সংরক্ষিত বিভাগে আবেদন করলে আপনার জাতিগত শংসাপত্রের নম্বর দিন।",
            "gu": "જો તમે અનામત શ્રેણીમાં અરજી કરતા હો, તો જ તમારો જાતિ પ્રમાણપત્ર નંબર દાખલ કરો.",
        },
    },
    {
        "id": "f_marks",
        "original_field": "Previous Qualifying Exam Percentage (%)*",
        "section": "Section A: Applicant Identity & Academic Details",
        "mandatory_status": "mandatory",
        "example": "78.40% (from your previous academic year marksheet)",
        "preserved_term": "Qualifying Exam Percentage",
        "source_excerpt": "7. Previous Qualifying Exam Percentage (%)*",
        "instructions": "Calculate aggregate percentage from your most recent completed board/university marksheet.",
        "common_mistakes": "Entering CGPA without converting to percentage, or guessing marks instead of checking marksheet.",
        "translations": {
            "en": "Enter the total percentage you scored in your last completed qualifying examination.",
            "kn": "ನಿಮ್ಮ ಹಿಂದಿನ ಅರ್ಹತಾ ಪರೀಕ್ಷೆಯಲ್ಲಿ ನೀವು ಗಳಿಸಿದ ಒಟ್ಟು ಶೇಕಡಾವಾರು ಅಂಕಗಳನ್ನು (%) ನಮೂದಿಸಿ.",
            "hi": "अपनी पिछली अर्हक परीक्षा में प्राप्त कुल प्रतिशत (%) दर्ज करें।",
            "ta": "உங்கள் முந்தைய தகுதித் தேர்வில் பெற்ற மொத்த சதவீதத்தை (%) உள்ளிடவும்.",
            "te": "మీ మునుపటి అర్హత పరీక్షలో సాధించిన మొత్తం శాతాన్ని (%) నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ മുൻ യോഗ്യതാ പരീക്ഷയിൽ നേടിയ ആകെ ശതമാനം (%) നൽകുക.",
            "mr": "तुमच्या मागील पात्रता परीक्षेत मिळालेली एकूण टक्केवारी (%) लिहा.",
            "bn": "আপনার পূর্ববর্তী যোগ্যতা অর্জনকারী পরীক্ষায় প্রাপ্ত মোট শতাংশ (%) লিখুন।",
            "gu": "તમારી અગાઉની લાયકાત પરીક્ષામાં મેળવેલ કુલ ટકાવારી (%) દાખલ કરો.",
        },
    },
    {
        "id": "f_income",
        "original_field": "Annual Family Income (in INR)*",
        "section": "Section B: Family Income & Banking Details",
        "mandatory_status": "mandatory",
        "example": "180000 (matching the exact amount on your Income Certificate)",
        "preserved_term": "Annual Family Income",
        "source_excerpt": "8. Annual Family Income (in INR)*",
        "instructions": "Enter the exact yearly family income stated on your official Income Certificate.",
        "common_mistakes": "Entering monthly salary instead of annual income, or guessing an amount different from the certificate.",
        "translations": {
            "en": "Enter the total yearly income of your family as printed on your official Income Certificate.",
            "kn": "ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ವರ್ಷದ ಒಟ್ಟು ಆದಾಯವನ್ನು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿರುವಂತೆ ಇಲ್ಲಿ ನಮೂದಿಸಿ.",
            "hi": "अपने आधिकारिक आय प्रमाण पत्र में दर्ज परिवार की कुल वार्षिक आय यहाँ लिखें।",
            "ta": "உங்கள் வருமானச் சான்றிதழில் உள்ளபடி குடும்பத்தின் மொத்த ஆண்டு வருமானத்தை உள்ளிடவும்.",
            "te": "మీ ఆదాయ ధృవీకరణ పత్రంలో ఉన్న విధంగా కుటుంబం యొక్క మొత్తం వార్షిక ఆదాయాన్ని నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ വരുമാന സർട്ടിഫിക്കറ്റിലുള്ളതുപോലെ കുടുംബത്തിന്റെ വാർഷിക വരുമാനം ഇവിടെ നൽകുക.",
            "mr": "तुमच्या उत्पन्न प्रमाणपत्रावर नमूद केलेले कुटुंबाचे एकूण वार्षिक उत्पन्न येथे लिहा.",
            "bn": "আপনার আয়ের শংসাপত্রে উল্লিখিত পরিবারের মোট বার্ষিক আয় এখানে লিখুন।",
            "gu": "તમારા આવકના પ્રમાણપત્રમાં દર્શાવેલ કુટુંબની કુલ વાર્ષિક આવક અહીં લખો.",
        },
    },
    {
        "id": "f_income_rd",
        "original_field": "Income Certificate RD / Reference Number*",
        "section": "Section B: Family Income & Banking Details",
        "mandatory_status": "mandatory",
        "example": "RD0038901234567",
        "preserved_term": "RD / Reference Number",
        "source_excerpt": "9. Income Certificate RD / Reference Number*",
        "instructions": "Copy the alphanumeric reference/RD number printed near the top or barcode of your Income Certificate.",
        "common_mistakes": "Confusing receipt number with the final issued certificate RD number, or using an expired certificate.",
        "translations": {
            "en": "Enter the official reference or RD number printed on your valid Income Certificate.",
            "kn": "ನಿಮ್ಮ ಮಾನ್ಯವಾದ ಆದಾಯ ಪ್ರಮಾಣಪತ್ರದ ಮೇಲೆ ಮುದ್ರಿಸಲಾದ ಅಧಿಕೃತ RD / ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपने वैध आय प्रमाण पत्र पर मुद्रित आधिकारिक संदर्भ या RD नंबर दर्ज करें।",
            "ta": "உங்கள் செல்லுபடியாகும் வருமானச் சான்றிதழில் அச்சிடப்பட்ட குறிப்பு / RD எண்ணை உள்ளிடவும்.",
            "te": "మీ చెల్లుబాటు అయ్యే ఆదాయ ధృవీకరణ పత్రంపై ఉన్న రిఫరెన్స్ లేదా RD నంబర్‌ను నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ സാധുവായ വരുമാന സർട്ടിഫിക്കറ്റിൽ അച്ചടിച്ചിട്ടുള്ള RD / റഫറൻസ് നമ്പർ നൽകുക.",
            "mr": "तुमच्या वैध उत्पन्न प्रमाणपत्रावरील अधिकृत संदर्भ किंवा RD क्रमांक लिहा.",
            "bn": "আপনার বৈধ আয়ের শংসাপত্রে মুদ্রিত রেফারেন্স বা RD নম্বরটি লিখুন।",
            "gu": "તમારા માન્ય આવક પ્રમાણપત્ર પર છપાયેલો સંદર્ભ અથવા RD નંબર દાખલ કરો.",
        },
    },
    {
        "id": "f_bank_acc",
        "original_field": "Bank Account Number (Applicant's Own Account)*",
        "section": "Section B: Family Income & Banking Details",
        "mandatory_status": "mandatory",
        "example": "309812345678 (must be active & Aadhaar-seeded)",
        "preserved_term": "DBT / Aadhaar-seeded Bank Account",
        "source_excerpt": "10. Bank Account Number (Applicant's Own Account)*",
        "instructions": "Enter the student's own active savings bank account number (linked to Aadhaar for DBT).",
        "common_mistakes": "Providing a parent's account number, a dormant/closed account, or an unlinked account.",
        "translations": {
            "en": "Provide your own active bank account number linked with Aadhaar so scholarship funds can be transferred directly.",
            "kn": "ವಿದ್ಯಾರ್ಥಿವೇತನ ನೇರವಾಗಿ ಜಮೆಯಾಗಲು ಆಧಾರ್ ಲಿಂಕ್ ಆಗಿರುವ ನಿಮ್ಮ ಸ್ವಂತ ಸಕ್ರಿಯ ಬ್ಯಾಂಕ್ ಖಾತೆ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
            "hi": "छात्रवृत्ति राशि सीधे प्राप्त करने के लिए आधार से जुड़ा अपना स्वयं का सक्रिय बैंक खाता नंबर दर्ज करें।",
            "ta": "உதவித்தொகை நேரடியாக வர ஆதார் இணைக்கப்பட்ட உங்கள் சொந்த செயலில் உள்ள வங்கிக் கணக்கு எண்ணை உள்ளிடவும்.",
            "te": "స్కాలర్‌షిప్ నేరుగా జమ కావడానికి ఆధార్‌తో అనుసంధానమైన మీ స్వంత క్రియాశీల బ్యాంక్ ఖాతా నంబర్‌ను నమోదు చేయండి.",
            "ml": "സ്കോളർഷിപ്പ് നേരിട്ട് ലഭിക്കുന്നതിനായി ആധാറുമായി ബന്ധിപ്പിച്ച നിങ്ങളുടെ സ്വന്തം ബാങ്ക് അക്കൗണ്ട് നമ്പർ നൽകുക.",
            "mr": "शिष्यवृत्ती थेट जमा होण्यासाठी आधारशी लिंक असलेला तुमचा स्वतःचा सक्रिय बँक खाते क्रमांक टाका.",
            "bn": "বৃত্তির টাকা সরাসরি পেতে আধার-সংযুক্ত আপনার নিজের সক্রিয় ব্যাংক অ্যাকাউন্ট নম্বর লিখুন।",
            "gu": "શિષ્યવૃત્તિ સીધી જમા થાય તે માટે આધાર સાથે લિંક થયેલ તમારો પોતાનો સક્રિય બેંક ખાતા નંબર લખો.",
        },
    },
    {
        "id": "f_ifsc",
        "original_field": "Bank IFSC Code*",
        "section": "Section B: Family Income & Banking Details",
        "mandatory_status": "mandatory",
        "example": "SBIN0001234 (11-character alphanumeric code)",
        "preserved_term": "IFSC Code",
        "source_excerpt": "11. Bank IFSC Code*",
        "instructions": "Check your bank passbook first page for the exact 11-character IFSC code (5th character is zero '0').",
        "common_mistakes": "Writing letter 'O' instead of zero '0', or using an old IFSC after bank mergers.",
        "translations": {
            "en": "Enter the 11-character IFSC code of your bank branch as printed on your latest passbook.",
            "kn": "ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿರುವ 11 ಅಕ್ಷರಗಳ ಬ್ಯಾಂಕ್ ಶಾಖೆಯ IFSC ಕೋಡ್ ಅನ್ನು ನಮೂದಿಸಿ.",
            "hi": "अपनी नवीनतम बैंक पासबुक पर छपा 11-अक्षरों का शाखा IFSC कोड दर्ज करें।",
            "ta": "உங்கள் வங்கி பாஸ்புக்கில் உள்ள 11 எழுத்து IFSC குறியீட்டை உள்ளிடவும்.",
            "te": "మీ బ్యాంక్ పాస్‌బుక్‌లో ఉన్న 11 అక్షరాల IFSC కోడ్‌ను నమోదు చేయండి.",
            "ml": "നിങ്ങളുടെ ബാങ്ക് പാസ്ബുക്കിൽ printed ആയ 11 അക്ഷര IFSC കോഡ് നൽകുക.",
            "mr": "तुमच्या बँक पासबुकवर असलेला 11 अक्षरी IFSC कोड अचूक लिहा.",
            "bn": "আপনার ব্যাংক পাসবুকে মুদ্রিত ১১-অক্ষরের IFSC কোডটি লিখুন।",
            "gu": "તમારી બેંક પાસબુક પર છપાયેલો 11-અક્ષરનો IFSC કોડ દાખલ કરો.",
        },
    },
    {
        "id": "f_hostel",
        "original_field": "Hostel / Day Scholar Status (Optional)",
        "section": "Section B: Family Income & Banking Details",
        "mandatory_status": "optional",
        "example": "Tick [X] Hosteller (if staying in recognized hostel) or Day Scholar",
        "preserved_term": "Hosteller / Day Scholar",
        "source_excerpt": "12. Hostel / Day Scholar Status (Optional)",
        "instructions": "Select whether you live in a hostel or commute from home; marked Optional on this sample form.",
        "common_mistakes": "Claiming Hosteller allowance without a hostel warden certificate if requested later.",
        "translations": {
            "en": "Optionally indicate whether you stay in a student hostel or commute from home (Day Scholar).",
            "kn": "ನೀವು ಹಾಸ್ಟೆಲ್‌ನಲ್ಲಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಾ ಅಥವಾ ಮನೆಯಿಂದ ಓದುತ್ತಿದ್ದೀರಾ (Day Scholar) ಎಂಬುದನ್ನು ಐಚ್ಛಿಕವಾಗಿ ಆಯ್ಕೆಮಾಡಿ.",
            "hi": "वैकल्पिक रूप से बताएं कि आप छात्रावास (Hosteller) में रहते हैं या घर से आते-जाते हैं।",
            "ta": "நீங்கள் விடுதியில் தங்குகிறீர்களா அல்லது வீட்டிலிருந்து வருகிறீர்களா என்பதை விருப்பத்தேர்வாகக் குறிப்பிடவும்.",
            "te": "మీరు హాస్టల్‌లో ఉంటున్నారా లేదా ఇంటి నుండి వస్తున్నారా అనేది ఐచ్ఛికంగా ఎంచుకోండి.",
            "ml": "നിങ്ങൾ ഹോസ്റ്റലിലാണോ അതോ വീട്ടിൽ നിന്നാണോ പഠിക്കുന്നത് എന്ന് തിരഞ്ഞെടുക്കുക (നിർബന്ധമല്ല).",
            "mr": "तुम्ही वसतिगृहात राहता की घरून ये-जा करता (Day Scholar) हे ऐच्छिकरित्या निवडा.",
            "bn": "আপনি হোস্টেলে থাকেন নাকি বাড়ি থেকে যাতায়াত করেন তা ঐচ্ছিকভাবে নির্বাচন করুন।",
            "gu": "તમે હોસ્ટેલમાં રહો છો કે ઘરેથી આવો છો તે વૈકલ્પિક રીતે જણાવો.",
        },
    },
]


def get_demo_fields(lang: LanguageCode) -> List[FormFieldExplanation]:
    out: List[FormFieldExplanation] = []
    for item in SAMPLE_FIELD_DEFS:
        tr = item["translations"]
        out.append(
            FormFieldExplanation(
                id=item["id"],
                original_field=item["original_field"],
                section=item["section"],
                simple_explanation=tr["en"],
                kannada_explanation=tr["kn"],
                selected_language_explanation=tr.get(lang, tr["en"]),
                selected_language_code=lang,
                example=item["example"],
                mandatory_status=item["mandatory_status"],
                instructions=item["instructions"],
                common_mistakes=item["common_mistakes"],
                source_excerpt=item["source_excerpt"],
                preserved_term=item["preserved_term"],
            )
        )
    return out


def get_demo_checklist() -> List[ChecklistDocumentItem]:
    return [
        ChecklistDocumentItem(
            id="doc_aadhaar",
            name="Aadhaar Card (Self-Attested Copy)",
            requirement_type="required",
            reason_from_form="Instruction 2 explicitly requires self-attested Aadhaar copy for identity verification.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_income",
            name="Valid Annual Family Income Certificate",
            requirement_type="required",
            reason_from_form="Instruction 2 and Section B Field 9 require a valid Income Certificate with RD number.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_marksheet",
            name="Previous Academic Year Marksheet",
            requirement_type="required",
            reason_from_form="Instruction 2 and Field 7 require marksheet proof of qualifying percentage.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_bank",
            name="Bank Passbook First Page (Aadhaar-Seeded)",
            requirement_type="required",
            reason_from_form="Instruction 2 and Fields 10-11 require applicant's active Aadhaar-seeded passbook copy.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_photo",
            name="Passport-Size Photograph",
            requirement_type="required",
            reason_from_form="Instruction 2 specifies attaching a passport-size photograph.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_caste",
            name="Caste / Category Certificate",
            requirement_type="optional",
            reason_from_form="Instruction 3: Required ONLY when applying under SC / ST / OBC / EWS reserved category.",
            status="missing",
        ),
        ChecklistDocumentItem(
            id="doc_domicile",
            name="Domicile / Residence Certificate",
            requirement_type="unclear",
            reason_from_form="Instruction 4: Conditional — required only if your Aadhaar address is outside the state.",
            status="missing",
        ),
    ]


def get_demo_instructions() -> List[str]:
    return [
        "Fill all fields marked with * (Mandatory) in BLOCK LETTERS or exactly as printed on your Aadhaar card.",
        "Attach self-attested copies of Aadhaar, Income Certificate, Previous Marksheet, Bank Passbook first page, and Passport photo.",
        "Attach Caste/Category Certificate ONLY if applying under SC / ST / OBC / EWS reserved category.",
        "Provide Domicile / Residence Certificate only if your Aadhaar address is outside the state.",
        "Double-check your 11-character Bank IFSC code and Aadhaar seeding to prevent DBT payment failure.",
    ]


def get_demo_eligibility_criteria() -> List[EligibilityCriterion]:
    return [
        EligibilityCriterion(
            id="crit_income",
            criterion_name="Annual Family Income Ceiling (Sample Criterion)",
            stated_rule="Annual family income from all sources must not exceed Rs. 2,50,000 (INR 2.5 Lakhs).",
            simple_explanation="Your family's total yearly income on the Income Certificate should be Rs. 2,50,000 or less.",
            user_field_key="annual_income",
        ),
        EligibilityCriterion(
            id="crit_marks",
            criterion_name="Minimum Qualifying Marks (Sample Criterion)",
            stated_rule="Minimum 50% aggregate marks in the previous qualifying examination.",
            simple_explanation="You need at least 50% total marks in your last passed exam.",
            user_field_key="previous_percentage",
        ),
        EligibilityCriterion(
            id="crit_domicile",
            criterion_name="State Residency & Recognized Course (Sample Criterion)",
            stated_rule="Applicant must be a state resident/domicile student enrolled in a recognized post-matric course.",
            simple_explanation="You must reside in the state and be currently studying in a recognized post-matric (Class 11+, degree, or diploma) institution.",
            user_field_key="is_resident_enrolled",
        ),
        EligibilityCriterion(
            id="crit_bank",
            criterion_name="Aadhaar-Seeded Bank Account (Sample Criterion)",
            stated_rule="Applicant must hold an active Aadhaar-seeded individual bank account for DBT.",
            simple_explanation="Your own bank account must be active and linked with Aadhaar (NPCI/DBT mapper).",
            user_field_key="has_aadhaar_bank",
        ),
    ]


def get_demo_official_sources() -> List[OfficialSource]:
    return [
        OfficialSource(
            title="National Scholarship Portal (NSP) — Government of India",
            url="https://scholarships.gov.in/",
            note="Official portal for central & state scholarship schemes, guidelines, and deadlines.",
        ),
        OfficialSource(
            title="Karnataka State Scholarship Portal (SSP Post-Matric)",
            url="https://ssp.postmatric.karnataka.gov.in/",
            note="Official state portal reference (shown as an illustrative example for Kannada/Karnataka users).",
        ),
    ]


def build_sample_scholarship_image_bytes() -> bytes:
    """Render a crisp, high-resolution sample scholarship form PNG so users can test real EasyOCR on it."""
    width, height = 1400, 1850
    img = Image.new("RGB", (width, height), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)

    # Border & header banner
    draw.rectangle([40, 40, width - 40, height - 40], outline=(37, 99, 235), width=3)
    draw.rectangle([40, 40, width - 40, 175], fill=(239, 246, 255), outline=(37, 99, 235), width=2)

    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 30)
        font_sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 22)
        font_body = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 20)
    except Exception:
        font_title = ImageFont.load_default()
        font_sub = font_title
        font_body = font_title

    draw.text((75, 68), "GOVERNMENT SCHOLARSHIP PORTAL (DEMO SAMPLE)", fill=(30, 58, 138), font=font_title)
    draw.text(
        (75, 115),
        "STATE POST-MATRIC MERIT-CUM-MEANS SCHOLARSHIP APPLICATION FORM",
        fill=(79, 70, 229),
        font=font_sub,
    )

    y = 205
    for line in SAMPLE_FORM_TEXT.splitlines()[3:]:
        if not line.strip():
            y += 14
            continue
        is_heading = line.isupper() or line.startswith("SECTION ") or line.startswith("INSTRUCTIONS") or line.startswith("PUBLISHED")
        font = font_sub if is_heading else font_body
        color = (30, 64, 175) if is_heading else (15, 23, 42)
        # Wrap long lines cleanly
        words = line.split(" ")
        current = ""
        for w in words:
            test = (current + " " + w).strip()
            if len(test) > 92:
                draw.text((75, y), current, fill=color, font=font)
                y += 30
                current = w
            else:
                current = test
        if current:
            draw.text((75, y), current, fill=color, font=font)
            y += 34

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
