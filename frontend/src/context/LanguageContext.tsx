import React, { createContext, useContext, useState, useEffect } from 'react';
import type { IndianLanguageCode } from '../types';
import { SUPPORTED_INDIAN_LANGUAGES } from '../services/languageService';

export type Language = IndianLanguageCode;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  detectedLanguage?: string;
  setDetectedLanguage: (lang: string) => void;
  t: (key: string, fallback?: string) => string;
}

const translations: Record<string, Record<string, string>> = {
  // Brand & Header
  brandTitle: {
    hi: 'साथी (SAATHI)',
    en: 'SAATHI',
    hinglish: 'SAATHI (साथी)',
    bn: 'সাথী (SAATHI)',
    mr: 'साथी (SAATHI)',
    ta: 'சாரதி (SAATHI)',
    te: 'సారథి (SAATHI)',
    gu: 'સાથી (SAATHI)',
    kn: 'ಸಾರಥಿ (SAATHI)',
    ml: 'സാരഥി (SAATHI)',
    pa: 'ਸਾਥੀ (SAATHI)',
    or: 'ସାଥୀ (SAATHI)',
    ur: 'ساتھی (SAATHI)'
  },
  brandTagline: {
    hi: 'आप अकेले नहीं हैं। साथी आपकी बात सुनने और सहायता से जोड़ने के लिए यहाँ है।',
    en: 'You are not alone. SAATHI is here to listen, support and connect you with help.',
    hinglish: 'Aap akele nahi hain. SAATHI aapki baat sunne aur help se jodne ke liye yahan hai.',
    bn: 'আপনি একা নন। সাথী আপনাকে শুনতে, সমর্থন করতে এবং সাহায্যের সাথে যুক্ত করতে এখানে রয়েছে।',
    mr: 'तुम्ही एकटे नाही आहात. साथी तुमचे ऐकण्यासाठी आणि मदत मिळवून देण्यासाठी येथे आहे.',
    ta: 'நீங்கள் தனியாக இல்லை. உங்கள் குரலை கேட்க சாரதி எப்போதும் உள்ளது.',
    te: 'మీరు ఒంటరిగా లేరు. మీ మాట వినడానికి మరియు సహాయం అందించడానికి సారథి ఇక్కడ ఉంది.',
    gu: 'તમે એકલા નથી. સાથી તમારી વાત સાંભળવા અને મદદ કરવા માટે અહીં છે.'
  },
  officialGovBanner: {
    hi: 'भारत सरकार • राष्ट्रीय निर्णय सहायता मंच',
    en: 'GOVERNMENT OF INDIA • NATIONAL DECISION SUPPORT PLATFORM',
    hinglish: 'GOVERNMENT OF INDIA • NATIONAL DECISION SUPPORT PLATFORM',
    bn: 'ভারত সরকার • জাতীয় সিদ্ধান্ত সহায়তা প্ল্যাটফর্ম',
    mr: 'भारत सरकार • राष्ट्रीय निर्णय सहाय्यता मंच',
    ta: 'இந்திய அரசு • தேசிய ஆதரவு தளம்',
    te: 'భారత ప్రభుత్వం • జాతీయ నిర్ణయ మద్దతు వేదిక',
    gu: 'ભારત સરકાર • રાષ્ટ્રીય નિર્ણય સહાયતા પ્લેટફોર્મ'
  },
  victimHelplineBanner: {
    hi: 'राष्ट्रीय अत्याचार पीड़ित सहायता एवं मानसिक कल्याण हेल्पलाइन',
    en: 'NATIONAL ATROCITY VICTIM SUPPORT & MENTAL WELL-BEING HELPLINE',
    hinglish: 'NATIONAL ATROCITY VICTIM SUPPORT & MENTAL WELL-BEING HELPLINE',
    bn: 'জাতীয় নির্যাতন শিকার সহায়তা ও মানসিক স্বাস্থ্য হেল্পলাইন',
    mr: 'राष्ट्रीय अत्याचार पीडित मदत आणि मानसिक आरोग्य हेल्पलाइन',
    ta: 'தேசிய பாதிக்கப்பட்டோர் ஆதரவு மற்றும் மனநல உதவி எண்',
    te: 'జాతీయ బాధితుల మద్దతు & మానసిక శ్రేయస్సు హెల్ప్‌లైన్',
    gu: 'રાષ્ટ્રીય અત્યાચાર પીડિત સહાય અને માનસિક સુખાકારી હેલ્પલાઇન'
  },
  heroMessage: {
    hi: 'आप अकेले नहीं हैं।',
    en: 'You are not alone.',
    hinglish: 'Aap akele nahi hain.',
    bn: 'আপনি একা নন।',
    mr: 'तुम्ही एकटे नाही आहात.',
    ta: 'நீங்கள் தனியாக இல்லை.',
    te: 'మీరు ఒంటరిగా లేరు.',
    gu: 'તમે એકલા નથી.',
    kn: 'ನೀವು ಒಂಟಿಯಾಗಿಲ್ಲ.',
    ml: 'നിങ്ങൾ തനിച്ചല്ല.',
    pa: 'ਤੁਸੀਂ ਇਕੱਲੇ ਨਹੀਂ ਹੋ।',
    or: 'ଆପଣ ଏକା ନୁହଁନ୍ତି।',
    ur: 'آپ اکیلے نہیں ہیں۔'
  },
  heroSubtitle: {
    hi: 'साथी आपकी बात सुनने, सहायता देने और आपको सही मदद से जोड़ने के लिए तैयार है।',
    en: 'SAATHI is here to listen, support and connect you with safe, confidential help.',
    hinglish: 'SAATHI aapki baat sunne aur safe help se jodne ke liye yahan hai.',
    bn: 'সাথী আপনাকে শুনতে, সমর্থন করতে এবং গোপনীয় সাহায্যের সাথে যুক্ত করতে প্রস্তুত।',
    mr: 'साथी तुमचे ऐकण्यासाठी, मदत करण्यासाठी आणि सुरक्षित मदतीशी जोडण्यासाठी येथे आहे.',
    ta: 'சாரதி உங்களுக்கு உதவவும், ரகசிய பாதுகாப்பான ஆதரவை வழங்கவும் தயாராக உள்ளது.',
    te: 'సారథి మీ మాట వినడానికి, భద్రమైన మరియు గోప్యమైన సహాయాన్ని అందించడానికి సిద్ధంగా ఉంది.',
    gu: 'સાથી તમારી વાત સાંભળવા અને સુરક્ષિત, ગુપ્ત સહાય સાથે જોડવા તૈયાર છે.'
  },
  trustBadge: {
    hi: 'सरकारी सहायता और पीड़ित कल्याण मंच • पूर्णतः सुरक्षित एवं गोपनीय',
    en: 'Government Support & Atrocity Victim Well-being Platform • 100% Confidential',
    hinglish: 'Government Support & Atrocity Victim Well-being Platform',
    bn: 'সরকারি সহায়তা এবং ভিকটিম কল্যাণ প্ল্যাটফর্ম',
    mr: 'शासकीय सहाय्यता आणि पीडित कल्याण व्यासपीठ',
    ta: 'அரசு ஆதரவு மற்றும் பாதிக்கப்பட்டோர் நல்வாழ்வு தளம்',
    te: 'ప్రభుత్వ సహాయం మరియు బాధితుల సంక్షేమ వేదిక',
    gu: 'સરકારી સહાય અને પીડિત કલ્યાણ પ્લેટફોર્મ'
  },

  // Navbar Items
  navHome: {
    hi: 'होम',
    en: 'Home',
    hinglish: 'Home',
    bn: 'হোম',
    mr: 'मुख्यपृष्ठ',
    ta: 'முகப்பு',
    te: 'హోమ్',
    gu: 'હોમ',
    kn: 'ಮುಖಪುಟ'
  },
  navAssessment: {
    hi: 'स्थिति मूल्यांकन',
    en: 'Condition Assessment',
    hinglish: 'Assessment',
    bn: 'অবস্থা মূল্যায়ন',
    mr: 'स्थिती मूल्यांकन',
    ta: 'நிலை மதிப்பீடு',
    te: 'పరిస్థితి అంచనా',
    gu: 'સ્થિતિ મૂલ્યાંકન',
    kn: 'ಸ್ಥಿತಿ ಮೌಲ್ಯಮಾಪನ'
  },
  navGetSupport: {
    hi: 'सहायता प्राप्त करें',
    en: 'Get Support',
    hinglish: 'Get Support',
    bn: 'সাহায্য পান',
    mr: 'मदत मिळवा',
    ta: 'ஆதரவு பெறவும்',
    te: 'సహాయం పొందండి',
    gu: 'સહાય મેળવો',
    kn: 'ಸಹಾಯ ಪಡೆಯಿರಿ'
  },
  navTalk: {
    hi: 'बोलकर बताएं',
    en: 'Talk',
    hinglish: 'Talk',
    bn: 'কথা বলুন',
    mr: 'बोला',
    ta: 'பேசுங்கள்',
    te: 'మాట్లాడండి',
    gu: 'વાત કરો',
    kn: 'ಮಾತನಾಡಿ'
  },
  navChat: {
    hi: 'चैट करें',
    en: 'Chat',
    hinglish: 'Chat',
    bn: 'চ্যাট',
    mr: 'चॅट',
    ta: 'அரட்டை',
    te: 'చాట్',
    gu: 'ચેટ',
    kn: 'ಚಾಟ್'
  },
  navCaseScore: {
    hi: 'मेरा केस और स्कोर',
    en: 'My Case & Score',
    hinglish: 'My Case & Score',
    bn: 'আমার কেস ও স্কোর',
    mr: 'माझे केस व स्कोअर',
    ta: 'என் வழக்கு & மதிப்பெண்',
    te: 'నా కేసు & స్కోరు',
    gu: 'મારો કેસ અને સ્કોર',
    kn: 'ನನ್ನ ಕೇಸ್ ಮತ್ತು ಸ್ಕೋರ್'
  },
  navDemoCenter: {
    hi: 'डेमो सेंटर',
    en: 'Demo Center',
    hinglish: 'Demo Center',
    bn: 'ডেমো সেন্টার',
    mr: 'डेमो केंद्र',
    ta: 'டெமோ மையம்',
    te: 'డెమో సెంటర్',
    gu: 'ડેમો સેન્ટર'
  },
  navEmergency: {
    hi: 'आपातकालीन',
    en: 'Emergency',
    hinglish: 'Emergency',
    bn: 'জরুরী',
    mr: 'तातडीची मदत',
    ta: 'அவசர உதவி',
    te: 'అత్యవసరం',
    gu: 'કટોકટી'
  },
  navSafeExit: {
    hi: 'सुरक्षित बाहर निकलें',
    en: 'Safe Exit',
    hinglish: 'Safe Exit',
    bn: 'নিরাপদ প্রস্থান',
    mr: 'सुरक्षित बाहेर पडा',
    ta: 'பாதுகாப்பான வெளியேறு',
    te: 'సురక్షిత నిష్క్రమణ',
    gu: 'સુરક્ષિત બહાર નીકળો'
  },
  navLoginProfile: {
    hi: 'नागरिक लॉगिन / प्रोफ़ाइल',
    en: 'Citizen Profile & Login',
    hinglish: 'Citizen Login',
    bn: 'নাগরিক প্রোফাইল / লগইন',
    mr: 'नागरिक प्रोफाइल / लॉगिन',
    ta: 'குடிமக்கள் சுயவிவரம்',
    te: 'పౌరుల ప్రొఫైల్',
    gu: 'નાગરિક પ્રોફાઇલ / લૉગિન'
  },

  // Landing Page Buttons & Text
  btnInstantStressCheck: {
    hi: 'तुरंत तनाव और स्थिति जांचें (Instant Survey)',
    en: 'Instant Stress & Trauma Check',
    hinglish: 'Instant Stress & Trauma Check',
    bn: 'তাৎক্ষণিক মানসিক চাপ পরীক্ষা',
    mr: 'त्वरित ताण व स्थिती तपासणी',
    ta: 'உடனடி மன அழுத்த சோதனை',
    te: 'తక్షణ ఒత్తిడి & గాయం తనిఖీ',
    gu: 'તાત્કાલિક તણાવ અને સ્થિતિ તપાસ'
  },
  btnEmergencyProfile: {
    hi: 'आपातकालीन प्रोफ़ाइल और लॉगिन',
    en: 'Emergency Profile & Login',
    hinglish: 'Emergency Profile & Login',
    bn: 'জরুরী প্রোফাইল ও লগইন',
    mr: 'तातडीची प्रोफाइल व लॉगिन',
    ta: 'அவசர சுயவிவரம் மற்றும் உள்நுழைவு',
    te: 'అత్యవసర ప్రొఫైల్ & లాగిన్',
    gu: 'કટોકટી પ્રોફાઇલ અને લૉગિન'
  },
  btnGetSupport: {
    hi: 'सहायता प्राप्त करें',
    en: 'GET SUPPORT',
    hinglish: 'GET SUPPORT',
    bn: 'সাহায্য পান',
    mr: 'मदत मिळवा',
    ta: 'ஆதரவு பெறவும்',
    te: 'సహాయం పొందండి',
    gu: 'સહાય મેળવો'
  },
  btnCheckCase: {
    hi: 'मेरा केस और रिपोर्ट देखें',
    en: 'CHECK MY CASE & REPORT',
    hinglish: 'CHECK MY CASE',
    bn: 'আমার কেস ও রিপোর্ট দেখুন',
    mr: 'माझी केस आणि अहवाल पहा',
    ta: 'என் வழக்கு மற்றும் அறிக்கையைப் பார்க்கவும்',
    te: 'నా కేసు & నివేదిక చూడండి',
    gu: 'મારો કેસ અને રિપોર્ટ જુઓ'
  },
  inImmediateDanger: {
    hi: 'क्या आप तुरंत किसी खतरे में हैं?',
    en: 'In immediate danger?',
    hinglish: 'In immediate danger?',
    bn: 'আপনি কি তাৎক্ষণিক বিপদে আছেন?',
    mr: 'तुम्ही तात्काळ धोक्यात आहात का?',
    ta: 'உடனடி ஆபத்தில் உள்ளீர்களா?',
    te: 'తక్షణ ప్రమాదంలో ఉన్నారా?',
    gu: 'શું તમે તાત્કાલિક જોખમમાં છો?'
  },
  callHelplinesBanner: {
    hi: 'NHAA हेल्पलाइन 14566 या पुलिस 112 पर तुरंत कॉल करें',
    en: 'Call NHAA Helpline 14566 or Police 112 immediately',
    hinglish: 'Call NHAA Helpline 14566 or Police 112',
    bn: 'NHAA হেল্পলাইন 14566 বা পুলিশ 112-এ অবিলম্বে কল করুন',
    mr: 'NHAA हेल्पलाइन 14566 किंवा पोलीस 112 वर त्वरित कॉल करा',
    ta: 'NHAA உதவி எண் 14566 அல்லது காவல்துறை 112 ஐ அழைக்கவும்',
    te: 'NHAA హెల్ప్‌లైన్ 14566 లేదా పోలీసు 112 కు కాల్ చేయండి',
    gu: 'NHAA હેલ્પલાઇન 14566 અથવા પોલીસ 112 પર કૉલ કરો'
  },
  getEmergencyNumbers: {
    hi: 'आपातकालीन नंबर देखें',
    en: 'Get Emergency Numbers',
    hinglish: 'Get Emergency Numbers',
    bn: 'জরুরী নম্বরগুলি দেখুন',
    mr: 'तातडीचे क्रमांक पहा',
    ta: 'அவசர எண்களைப் பெறுங்கள்',
    te: 'అత్యవసర నంబర్లను పొందండి',
    gu: 'કટોકટી નંબરો જુઓ'
  },

  // Case Status & Report Page
  caseReportTitle: {
    hi: 'मेरा केस एवं सहायता प्रगति रिपोर्ट',
    en: 'My Case & Support Progress Report',
    hinglish: 'My Case & Support Progress Report',
    bn: 'আমার কেস এবং সহায়তা অগ্রগতি প্রতিবেদন',
    mr: 'माझी केस आणि सहाय्यता प्रगती अहवाल',
    ta: 'என் வழக்கு மற்றும் முன்னேற்ற அறிக்கை',
    te: 'నా కేసు & సహాయ ప్రగతి నివేదిక',
    gu: 'મારો કેસ અને સહાય પ્રગતિ રિપોર્ટ'
  },
  caseReportSubtitle: {
    hi: 'अपनी सहायता का विवरण, स्कोर और सुधार का तुलनात्मक विश्लेषण देखें।',
    en: 'Track your support request status, condition score, and before vs now progress securely.',
    hinglish: 'Apna support status, condition score aur before vs now progress dekhein.',
    bn: 'আপনার অনুরোধের অবস্থা, স্কোর এবং আগের ও বর্তমান তুলনা দেখুন।',
    mr: 'तुमच्या मदतीची स्थिती, स्कोअर आणि पूर्वी व आत्ताची तुलना पहा.',
    ta: 'உங்கள் வழக்கு நிலை மற்றும் மதிப்பீட்டு ஒப்பீட்டைக் கண்காணிக்கவும்.',
    te: 'మీ సహాయ స్థితి మరియు మునుపటి vs ప్రస్తుత పురోగతిని ట్రాక్ చేయండి.',
    gu: 'તમારી સહાય સ્થિતિ અને અગાઉના વિરુદ્ધ વર્તમાન પ્રગતિ ટ્રેક કરો.'
  },
  caseReferenceId: {
    hi: 'केस संदर्भ आईडी',
    en: 'CASE REFERENCE ID',
    hinglish: 'CASE REFERENCE ID',
    bn: 'কেস রেফারেন্স আইডি',
    mr: 'केस संदर्भ आयडी',
    ta: 'வழக்கு குறிப்பு எண்',
    te: 'కేసు రిఫరెన్స్ ఐడీ',
    gu: 'કેસ સંદર્ભ આઈડી'
  },
  supportJourneyActive: {
    hi: 'सहायता यात्रा सक्रिय',
    en: 'Support Journey Active',
    hinglish: 'Support Journey Active',
    bn: 'সহায়তা যাত্রা সক্রিয়',
    mr: 'मदत प्रवास सक्रिय',
    ta: 'ஆதரவு பயணம் செயலில் உள்ளது',
    te: 'మద్దతు ప్రయాణం చురుకుగా ఉంది',
    gu: 'સહાય યાત્રા સક્રિય'
  },
  districtAndRegion: {
    hi: 'जिला एवं क्षेत्र',
    en: 'District & Region',
    hinglish: 'District & Region',
    bn: 'জেলা এবং অঞ্চল',
    mr: 'जिल्हा आणि प्रदेश',
    ta: 'மாவட்டம் & பகுதி',
    te: 'జిల్లా & ప్రాంతం',
    gu: 'જિલ્લો અને પ્રદેશ'
  },
  assignedSupport: {
    hi: 'नियुक्त सहायता दल',
    en: 'Assigned Support',
    hinglish: 'Assigned Support',
    bn: 'নিযুক্ত সহায়তা দল',
    mr: 'नियुक्त सहाय्यता पथक',
    ta: 'ஒதுக்கப்பட்ட ஆதரவு குழு',
    te: 'కేటాయించిన మద్దతు బృందం',
    gu: 'સોંપેલ સહાય ટીમ'
  },
  clinicalTriageMetric: {
    hi: 'क्लिनिकल ट्राइएज मेट्रिक • साथी संवेदनशीलता सूचकांक (SVI)',
    en: 'CLINICAL TRIAGE METRIC • SAATHI VULNERABILITY INDEX (SVI)',
    hinglish: 'CLINICAL TRIAGE METRIC • SAATHI VULNERABILITY INDEX (SVI)',
    bn: 'ক্লিনিক্যাল ট্রায়াজ মেট্রিক • সাথী দুর্বলতা সূচক (SVI)',
    mr: 'क्लिनिकल ट्रायज मेट्रिक • साथी असुरक्षितता निर्देशांक (SVI)',
    ta: 'மருத்துவ முன்னுரிமை அளவீடு • சாரதி பாதிப்பு குறியீடு (SVI)',
    te: 'క్లినికల్ ట్రయాజ్ మెట్రిక్ • సారథి దుర్బలత్వ సూచిక (SVI)',
    gu: 'ક્લિનિકલ ટ્રાયેજ મેટ્રિક • સાથી નબળાઈ સૂચકાંક (SVI)'
  },
  patientScoreTitle: {
    hi: 'पीड़ित स्थिति विश्लेषण स्कोर',
    en: 'Patient Condition Analysis Score',
    hinglish: 'Patient Condition Analysis Score',
    bn: 'রোগীর অবস্থা বিশ্লেষণ স্কোর',
    mr: 'रुग्ण स्थिती विश्लेषण स्कोअर',
    ta: 'பாதிக்கப்பட்டோர் நிலை பகுப்பாய்வு மதிப்பெண்',
    te: 'బాధితుల పరిస్థితి విశ్లేషణ స్కోరు',
    gu: 'પીડિત સ્થિતિ વિશ્લેષણ સ્કોર'
  },
  patientScoreDesc: {
    hi: 'यह स्कोर आपके भावनात्मक तनाव, शारीरिक सुरक्षा और आवश्यक सहायता की प्राथमिकताओं का मूल्यांकन करता है।',
    en: 'This score evaluates emotional distress, immediate physical safety threats, and social support levels to prioritize rapid care.',
    hinglish: 'Ye score emotional distress aur physical safety threats ko evaluate karta hai.',
    bn: 'এই স্কোর আপনার মানসিক চাপ, শারীরিক নিরাপত্তা এবং সহায়তার অগ্রাধিকার মূল্যায়ন করে।',
    mr: 'हा स्कोअर तुमच्या मानसिक ताण, शारीरिक सुरक्षितता आणि तातडीच्या मदतीचे मूल्यांकन करतो.',
    ta: 'இந்த மதிப்பெண் உங்கள் மன அழுத்தம் மற்றும் உடல் பாதுகாப்பை மதிப்பிடுகிறது.',
    te: 'ఈ స్కోరు మీ భావోద్వేగ ఒత్తిడి మరియు భద్రతా ప్రమాదాలను అంచనా వేస్తుంది.',
    gu: 'આ સ્કોર તમારા માનસિક તણાવ અને શારીરિક સલામતીનું મૂલ્યાંકન કરે છે.'
  },
  calculatedScore: {
    hi: 'गणना किया गया स्कोर',
    en: 'Calculated Score',
    hinglish: 'Calculated Score',
    bn: 'গণনাকৃত স্কোর',
    mr: 'गणना केलेला स्कोअर',
    ta: 'கணக்கிடப்பட்ட மதிப்பெண்',
    te: 'లెక్కించిన స్కోరు',
    gu: 'ગણતરી કરેલ સ્કોર'
  },
  notYetCalculated: {
    hi: 'अभी गणना नहीं हुई',
    en: 'Not Yet Calculated',
    hinglish: 'Not Yet Calculated',
    bn: 'এখনো গণনা করা হয়নি',
    mr: 'अद्याप गणना झालेली नाही',
    ta: 'இன்னும் கணக்கிடப்படவில்லை',
    te: 'ఇంకా లెక్కించబడలేదు',
    gu: 'હજી ગણતરી થયેલ નથી'
  },
  awaitingInput: {
    hi: 'सर्वेक्षण / इनपुट प्रतीक्षित',
    en: 'AWAITING INPUT',
    hinglish: 'AWAITING INPUT',
    bn: 'ইনপুট প্রতীক্ষিত',
    mr: 'इनपुट प्रलंबित',
    ta: 'உள்ளீட்டிற்காக காத்திருக்கிறது',
    te: 'ఇన్‌పుట్ కోసం వేచి ఉంది',
    gu: 'ઇનપુટની રાહ જુએ છે'
  },
  conditionNotAnalyzedYet: {
    hi: 'आपकी स्थिति का अभी मूल्यांकन नहीं हुआ है',
    en: 'Your Condition Has Not Been Analyzed Yet',
    hinglish: 'Your Condition Has Not Been Analyzed Yet',
    bn: 'আপনার অবস্থা এখনো বিশ্লেষণ করা হয়নি',
    mr: 'तुमच्या स्थितीचे अद्याप विश्लेषण झालेले नाही',
    ta: 'உங்கள் நிலை இன்னும் பகுப்பாய்வு செய்யப்படவில்லை',
    te: 'మీ పరిస్థితి ఇంకా విశ్లేషించబడలేదు',
    gu: 'તમારી સ્થિતિનું હજી વિશ્લેષણ થયું નથી'
  },
  conditionNotAnalyzedDesc: {
    hi: 'सटीक स्थिति और स्कोर जानने के लिए नीचे दिए गए तरीकों में से एक चुनें। तुरंत आपका स्कोर आपकी रिपोर्ट में दर्ज हो जाएगा।',
    en: 'To calculate an accurate condition and vulnerability score, choose your preferred method below. Our AI will analyze your response and immediately add it to your report.',
    hinglish: 'Apna score janne ke liye niche diye option se check-in karein. Turant report me add ho jayega.',
    bn: 'সঠিক স্কোর গণনা করতে নীচের একটি পদ্ধতি চয়ন করুন। অবিলম্বে আপনার রিপোর্টে যুক্ত হবে।',
    mr: 'अचूक स्कोअर मिळविण्यासाठी खालीलपैकी एक पर्याय निवडा. लगेच अहवालात जोडला जाईल.',
    ta: 'துல்லியமான மதிப்பெண்ணைக் கணக்கிட கீழே உள்ள முறையைத் தேர்வுசெய்யவும்.',
    te: 'ఖచ్చితమైన స్కోరును లెక్కించడానికి క్రింది పద్ధతిని ఎంచుకోండి.',
    gu: 'ચોક્કસ સ્કોર મેળવવા માટે નીચેની પદ્ધતિ પસંદ કરો.'
  },
  analyzeViaVoice: {
    hi: 'आवाज द्वारा विश्लेषण (Voice Check-In)',
    en: 'Analyze via Voice Assistant',
    hinglish: 'Analyze via Voice Assistant',
    bn: 'ভয়েস দিয়ে বিশ্লেষণ করুন',
    mr: 'आवाजाद्वारे विश्लेषण करा',
    ta: 'குரல் மூலம் பகுப்பாய்வு',
    te: 'వాయిస్ ద్వారా విశ్లేషణ',
    gu: 'અવાજ દ્વારા વિશ્લેષણ'
  },
  analyzeViaChat: {
    hi: 'चैट द्वारा विश्लेषण (Chat Check-In)',
    en: 'Analyze via Chatbot',
    hinglish: 'Analyze via Chatbot',
    bn: 'চ্যাটবট দিয়ে বিশ্লেষণ করুন',
    mr: 'चॅटद्वारे विश्लेषण करा',
    ta: 'அரட்டை மூலம் பகுப்பாய்வு',
    te: 'చాట్‌బాట్ ద్వారా విశ్లేషణ',
    gu: 'ચેટ દ્વારા વિશ્લેષણ'
  },
  analyzeViaSurvey: {
    hi: 'त्वरित प्रश्नोत्तरी सर्वे (Quick Survey)',
    en: 'Take Instant Survey Check-In',
    hinglish: 'Take Instant Survey Check-In',
    bn: 'তাৎক্ষণিক সমীক্ষা চেক-ইন',
    mr: 'त्वरित सर्वेक्षण तपासा',
    ta: 'உடனடி கணக்கெடுப்பு',
    te: 'తక్షణ సర్వే చెక్-ఇన్',
    gu: 'ઝડપી સર્વેક્ષણ ચેક-ઇન'
  },

  // Before vs Now Comparative Analysis
  beforeVsNowTitle: {
    hi: 'पहले और अब का तुलनात्मक विश्लेषण (Before vs Now Comparison)',
    en: 'Before vs Now Comparative Analysis',
    hinglish: 'Before vs Now Comparative Analysis',
    bn: 'আগের এবং বর্তমান তুলনামূলক বিশ্লেষণ',
    mr: 'पूर्वी आणि आत्ताचे तुलनात्मक विश्लेषण',
    ta: 'முந்தைய vs தற்போதைய ஒப்பீட்டு பகுப்பாய்வு',
    te: 'మునుపటి vs ప్రస్తుత తులనాత్మక విశ్లేషణ',
    gu: 'અગાઉ અને અત્યારનું તુલનાત્મક વિશ્લેષણ'
  },
  beforeVsNowSubtitle: {
    hi: 'आपके पहले के सर्वे और वर्तमान सर्वे के बीच तनाव, सुरक्षा और मानसिक स्थिति में आए बदलाव का विवरण।',
    en: 'Detailed progression tracking between your previous assessment and current assessment.',
    hinglish: 'Previous assessment aur current assessment ke beech ka comparison.',
    bn: 'আপনার আগের এবং বর্তমান মূল্যায়নের মধ্যে পরিবর্তনের বিস্তারিত বিবরণ।',
    mr: 'मागील मूल्यांकन आणि वर्तमान मूल्यांकनामधील बदलांचा सविस्तर तपशील.',
    ta: 'உங்கள் முந்தைய மற்றும் தற்போதைய மதிப்பீட்டிற்கு இடையிலான முன்னேற்ற விவரம்.',
    te: 'మీ మునుపటి మరియు ప్రస్తుత అసెస్‌మెంట్ మధ్య మార్పుల వివరాలు.',
    gu: 'તમારા અગાઉના અને વર્તમાન મૂલ્યાંકન વચ્ચેના ફેરફારોની વિગતો.'
  },
  labelPreviousAssessment: {
    hi: 'पहले का मूल्यांकन (Before / Earlier Survey)',
    en: 'Previous Assessment (Before)',
    hinglish: 'Previous Assessment (Before)',
    bn: 'আগের মূল্যায়ন (Before)',
    mr: 'पूर्वीचे मूल्यांकन (Before)',
    ta: 'முந்தைய மதிப்பீடு (Before)',
    te: 'మునుపటి అసెస్‌మెంట్ (Before)',
    gu: 'અગાઉનું મૂલ્યાંકન (Before)'
  },
  labelCurrentAssessment: {
    hi: 'वर्तमान मूल्यांकन (Now / Current Survey)',
    en: 'Current Assessment (Now)',
    hinglish: 'Current Assessment (Now)',
    bn: 'বর্তমান মূল্যায়ন (Now)',
    mr: 'वर्तमान मूल्यांकन (Now)',
    ta: 'தற்போதைய மதிப்பீடு (Now)',
    te: 'ప్రస్తుత అసెస్‌మెంట్ (Now)',
    gu: 'વર્તમાન મૂલ્યાંકન (Now)'
  },
  whatWasBefore: {
    hi: 'पहले क्या स्थिति थी? (What Was Before)',
    en: 'What Was Observed Before',
    hinglish: 'What Was Observed Before',
    bn: 'আগে কী অবস্থা ছিল?',
    mr: 'पूर्वी काय स्थिती होती?',
    ta: 'முன்பு என்ன நிலை இருந்தது?',
    te: 'ముందు పరిస్థితి ఎలా ఉంది?',
    gu: 'પહેલા શું સ્થિતિ હતી?'
  },
  whatIsNow: {
    hi: 'अब क्या स्थिति है? (What Is Now)',
    en: 'What Is The Condition Now',
    hinglish: 'What Is The Condition Now',
    bn: 'এখন কী অবস্থা?',
    mr: 'आता काय स्थिती आहे?',
    ta: 'தற்போது என்ன நிலை உள்ளது?',
    te: 'ఇప్పుడు పరిస్థితి ఏమిటి?',
    gu: 'હવે શું સ્થિતિ છે?'
  },
  clinicalActionSummary: {
    hi: 'विश्लेषण एवं सहायता निर्देश (Action & Progress Summary)',
    en: 'Analysis & Support Action Summary',
    hinglish: 'Analysis & Support Action Summary',
    bn: 'বিশ্লেষণ ও সহায়তা সারসংক্ষেপ',
    mr: 'विश्लेषण आणि सहाय्यता कृती सारांश',
    ta: 'பகுப்பாய்வு & ஆதரவு நடவடிக்கை சுருக்கம்',
    te: 'విశ్లేషణ & చర్య సారాంశం',
    gu: 'વિશ્લેષણ અને સહાય પગલાંનો સારાંશ'
  },
  btnTakeFollowUpSurvey: {
    hi: 'पुनः सर्वे / फॉलो-अप चेक-इन लें (Take Follow-Up Survey)',
    en: 'Take Follow-up Survey / Re-evaluate',
    hinglish: 'Take Follow-up Survey / Re-evaluate',
    bn: 'পুনরায় সমীক্ষা নিন (Follow-Up)',
    mr: 'पुन्हा सर्वेक्षण घ्या (Follow-Up)',
    ta: 'மீண்டும் கணக்கெடுப்பு எடுக்கவும்',
    te: 'మళ్లీ సర్వే తీసుకోండి (Follow-Up)',
    gu: 'ફરીથી સર્વેક્ષણ લો (Follow-Up)'
  },
  btnSimulateFollowUp: {
    hi: 'डेमो: दूसरा सर्वे तुरंत जोड़ें (Simulate Follow-Up)',
    en: 'Demo: Add Calmer Follow-Up Survey',
    hinglish: 'Demo: Add Calmer Follow-Up Survey',
    bn: 'ডেমো: ফলো-আপ সমীক্ষা যোগ করুন',
    mr: 'डेमो: फॉलो-अप सर्वेक्षण जोडा',
    ta: 'டெமோ: பின்தொடர் கணக்கெடுப்பு சேர்க்கவும்',
    te: 'డెమో: ఫాలో-అప్ సర్వే జోడించండి',
    gu: 'ડેમો: ફોલો-અપ સર્વે ઉમેરો'
  },

  // Chatbot Page UI
  chatTitle: {
    hi: 'साथी निजी सहायता सहायक',
    en: 'SAATHI Private Support Assistant',
    hinglish: 'SAATHI Private Support Assistant',
    bn: 'সাথী ব্যক্তিগত সহায়তা সহকারী',
    mr: 'साथी खाजगी मदत सहाय्यक',
    ta: 'சாரதி தனிப்பட்ட ஆதரவு உதவியாளர்',
    te: 'సారథి ప్రైవేట్ మద్దతు సహాయకుడు',
    gu: 'સાથી ખાનગી સહાય સહાયક'
  },
  takeYourTime: {
    hi: 'अपना समय लें। हम आपकी बात सुनने के लिए यहाँ हैं।',
    en: 'Take your time. We are here to listen.',
    hinglish: 'Take your time. Hum sunne ke liye yahan hain.',
    bn: 'আপনার সময় নিন। আমরা শোনার জন্য এখানে আছি।',
    mr: 'आपला वेळ घ्या. आम्ही तुमचे ऐकण्यासाठी येथे आहोत.',
    ta: 'உங்கள் நேரத்தை எடுத்துக் கொள்ளுங்கள். நாங்கள் கேட்க தயாராக இருக்கிறோம்.',
    te: 'మీ సమయం తీసుకోండి. మేము వినడానికి ఇక్కడ ఉన్నాము.',
    gu: 'તમારો સમય લો. અમે તમારી વાત સાંભળવા માટે અહીં છીએ.'
  },
  chatInputPlaceholder: {
    hi: 'अपने शब्दों में लिखें या जो महसूस कर रहे हैं बताएं...',
    en: 'Type your message in your own words...',
    hinglish: 'Type your message in your own words...',
    bn: 'আপনার নিজের ভাষায় লিখুন...',
    mr: 'आपल्या शब्दांत लिहा किंवा काय वाटते ते सांगा...',
    ta: 'உங்கள் சொந்த வார்த்தைகளில் தட்டச்சு செய்யவும்...',
    te: 'మీ స్వంత మాటల్లో టైప్ చేయండి...',
    gu: 'તમારા પોતાના શબ્દોમાં લખો...'
  },
  btnSend: {
    hi: 'भेजें',
    en: 'Send',
    hinglish: 'Send',
    bn: 'পাঠান',
    mr: 'पाठवा',
    ta: 'அனுப்பு',
    te: 'పంపండి',
    gu: 'મોકલો'
  },
  btnPreferNotToSay: {
    hi: 'अभी नहीं बताना चाहते',
    en: 'Prefer not to say',
    hinglish: 'Prefer not to say',
    bn: 'এখন বলতে চাই না',
    mr: 'सध्या सांगू इच्छित नाही',
    ta: 'சொல்ல விரும்பவில்லை',
    te: 'చెప్పడానికి ఇష్టపడటం లేదు',
    gu: 'હમણાં કહેવા માંગતા નથી'
  },
  btnHumanSupport: {
    hi: 'परामर्शदाता से बात करें',
    en: 'Human Support',
    hinglish: 'Human Support',
    bn: 'পরামর্শদাতার সাথে কথা বলুন',
    mr: 'समुपदेशकाशी बोला',
    ta: 'மனித ஆதரவு',
    te: 'మానవ మద్దతు',
    gu: 'કાઉન્સિલર સાથે વાત કરો'
  },
  cardMode: {
    hi: 'कार्ड मोड',
    en: 'Card Mode',
    hinglish: 'Card Mode'
  },
  chatMode: {
    hi: 'चैट मोड',
    en: 'Chat Mode',
    hinglish: 'Chat Mode'
  },
  listenButton: {
    hi: 'सुनें',
    en: 'Listen',
    hinglish: 'Listen'
  },
  copyButton: {
    hi: 'कॉपी',
    en: 'Copy',
    hinglish: 'Copy'
  },
  safetyNotice: {
    hi: 'आपकी सुरक्षा सबसे महत्वपूर्ण है',
    en: 'Your safety is important',
    hinglish: 'Your safety is important'
  },
  humanSupportAvailable: {
    hi: 'आप अभी किसी प्रशिक्षित सहायता अधिकारी से सीधे बात कर सकते हैं।',
    en: 'You can speak with a human support officer right now.',
    hinglish: 'Aap abhi counsellor se baat kar sakte hain.'
  },
  callEmergencyNow: {
    hi: 'हेल्पलाइन 14566 पर तुरंत कॉल करें',
    en: 'Call Emergency 14566',
    hinglish: 'Call Emergency 14566'
  },

  // Dimensions
  threatVulnerability: {
    hi: 'खतरे की संवेदनशीलता',
    en: 'Threat Vulnerability',
    hinglish: 'Threat Vulnerability',
    bn: 'হুমকির ঝুঁকি',
    mr: 'धोका असुरक्षितता',
    ta: 'அச்சுறுத்தல் பாதிப்பு',
    te: 'ముప్పు దుర్బలత్వం',
    gu: 'જોખમ નબળાઈ'
  },
  psychologicalDistress: {
    hi: 'मानसिक तनाव एवं चिंता',
    en: 'Psychological Distress',
    hinglish: 'Psychological Distress',
    bn: 'মানসিক যন্ত্রণা',
    mr: 'मानसिक ताणतणाव',
    ta: 'மன உளைச்சல்',
    te: 'మానసిక వేదన',
    gu: 'માનસિક તણાવ'
  },
  emergencySafeguard: {
    hi: 'आपातकालीन सुरक्षा कवच',
    en: 'Emergency Safeguard',
    hinglish: 'Emergency Safeguard',
    bn: 'জরুরী সুরক্ষা',
    mr: 'तातडीचे संरक्षण',
    ta: 'அவசர பாதுகாப்பு',
    te: 'అత్యవసర రక్షణ',
    gu: 'કટોકટી સુરક્ષા'
  },

  // Timeline
  stepReceived: { hi: 'सहायता अनुरोध प्राप्त हुआ', en: 'Support Request Received', hinglish: 'Support Request Received' },
  stepReview: { hi: 'समीक्षा के अधीन', en: 'Under Review', hinglish: 'Under Review' },
  stepAssigned: { hi: 'सहायता नियुक्त की गई', en: 'Support Assigned', hinglish: 'Support Assigned' },
  stepFollowUp: { hi: 'अनुवर्ती निर्धारित', en: 'Follow-up Scheduled', hinglish: 'Follow-up Scheduled' },

  // Helplines
  helplineNhaa: {
    hi: 'राष्ट्रीय अत्याचार निवारण हेल्पलाइन: 14566',
    en: 'National Helpline Against Atrocities: 14566',
    hinglish: 'NHAA Helpline: 14566'
  },
  helplineTelemanas: {
    hi: 'टेली-मानस मानसिक स्वास्थ्य सहायता: 14416',
    en: 'Tele-MANAS Mental Health Support: 14416',
    hinglish: 'Tele-MANAS Helpline: 14416'
  },
  safeExit: { hi: 'सुरक्षित बाहर निकलें (Safe Exit)', en: 'Safe Exit', hinglish: 'Safe Exit' }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('hi');
  const [detectedLanguage, setDetectedLanguage] = useState<string>('Hindi (हिन्दी)');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('saarthi_language_pref');
      if (stored) {
        setLanguage(stored as Language);
        const found = SUPPORTED_INDIAN_LANGUAGES.find(l => l.code === stored);
        if (found) {
          setDetectedLanguage(`${found.name} (${found.nativeName})`);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    try {
      localStorage.setItem('saarthi_language_pref', lang);
    } catch {
      // ignore
    }
    const found = SUPPORTED_INDIAN_LANGUAGES.find(l => l.code === lang);
    if (found) {
      setDetectedLanguage(`${found.name} (${found.nativeName})`);
    }
  };

  const t = (key: string, fallback?: string): string => {
    if (translations[key]) {
      const currentEntry = translations[key];
      if (currentEntry[language]) {
        return currentEntry[language];
      }
      if (currentEntry['hi'] && language !== 'en') {
        return currentEntry['hi'];
      }
      if (currentEntry['en']) {
        return currentEntry['en'];
      }
    }
    return fallback !== undefined ? fallback : key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: handleSetLanguage,
        detectedLanguage,
        setDetectedLanguage,
        t
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
