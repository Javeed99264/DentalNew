import { DoctorProfile, BlogPost, GalleryItem, Testimonial } from './types';

// Clinic general information
export const CLINIC_INFO = {
  name: "Elite Neurocare & Orthodontic Centre",
  tagline: "Advanced Neurology | Modern Orthodontics | Compassionate Care",
  phone: "07411715672",
  phoneDisplay: "+91 74117 15672",
  emergencyPhone: "+91 74117 15672",
  email: "contact@eliteneurocare.com",
  address: "Building No 5, Opposite Sadar Gov. High School, Temple Street Bye Lane, Bazar, Cooch Behar - 736101, West Bengal.",
  neuroOperatingHours: [
    { days: "Mon – Fri", hours: "3:00 PM – 8:00 PM" },
    { days: "Sat & Sun", hours: "Closed" }
  ],
  orthoOperatingHours: [
    { days: "Mon – Wed, Fri", hours: "4:00 PM – 8:00 PM" },
    { days: "Thu, Sat & Sun", hours: "Closed" }
  ]
};

// Doctors data
export const DOCTORS: DoctorProfile[] = [
  {
    id: 'neuro',
    name: "Dr. Rajib Dutta",
    title: "Senior Consultant Neurologist",
    specialization: "Stroke, Epilepsy, Migraine & Movement Disorders",
    degrees: ["MBBS", "MD (Internal Medicine)", "DM (Neurology)"],
    experience: "15+ Years of Dedicated Clinical Excellence",
    consultationFee: 700,
    timings: "Monday – Friday\nMorning Session\n11:30 AM – 2:00 PM\nEvening Session\n03:00 PM – 08:00 PM\nSaturday & Sunday Closed",
    achievements: [
      "Successfully treated over 10,000+ complex neurological cases",
      "Pioneered acute stroke thrombolysis protocols in Northern West Bengal",
      "Published 20+ research papers in international medical journals"
    ],
    memberships: [
      "Indian Academy of Neurology (IAN)",
      "American Academy of Neurology (AAN)",
      "Neurological Society of India (NSI)"
    ],
    awards: [
      "Vanguard Clinical Excellence Award (2023)",
      "Distinguished Stroke Specialist of the Year (2021)"
    ],
    photo: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=1000&auto=format&fit=crop", // placeholder or dynamic
    googleMapUrl: "https://maps.google.com/maps?q=Opposite+Sadar+Gov+High+School+Cooch+Behar&t=&z=13&ie=UTF8&iwloc=&output=embed"
  },
  {
    id: 'ortho',
    name: "Dr. Swatilekha Roy Sarkar",
    title: "Chief Consultant Orthodontist & Dental Surgeon",
    specialization: "Invisalign Certified, Cosmetic Smile Design, Clear Aligners & Braces",
    degrees: ["BDS", "MDS (Orthodontics & Dentofacial Orthopaedics)"],
    experience: "10+ Years of Transforming Smiles & Dental Aesthetics",
    consultationFee: 300,
    timings: "Mon – Wed, Fri\nMorning Session\n11:30 AM – 2:00 PM\nEvening Session\n04:00 PM – 08:00 PM\nThursday, Sat & Sun Closed",
    achievements: [
      "Platinum Invisalign provider in West Bengal",
      "Expertise in custom dental implants and full mouth rehabilitation",
      "Treated 4,000+ happy orthodontic smile transformations"
    ],
    memberships: [
      "Indian Orthodontic Society (IOS)",
      "Indian Dental Association (IDA)",
      "World Federation of Orthodontists (WFO)"
    ],
    awards: [
      "Best Cosmetic Smile Designer Award (2022)",
      "Outstanding Young Dentist Award (2020)"
    ],
    photo: "/src/assets/images/dr_swatilekha_1783499240079.jpg",
    googleMapUrl: "https://maps.google.com/maps?q=Opposite+Sadar+Gov+High+School+Cooch+Behar&t=&z=13&ie=UTF8&iwloc=&output=embed"
  }
];

// Neurology & Orthodontics services list
export const NEURO_SERVICES = [
  { id: "stroke", name: "Stroke & Brain Injury Care", desc: "Rapid clinical assessment, rehabilitation plans, and high-fidelity preventive care for acute ischemic and hemorrhagic stroke." },
  { id: "migraine", name: "Migraine & Headache Management", desc: "Advanced neuro-modulatory treatments, trigger identification, and customized chronic prophylaxis management." },
  { id: "epilepsy", name: "Epilepsy & Seizure Disorders", desc: "Comprehensive electroencephalogram (EEG) diagnostics, pharmacological optimization, and specialized pediatric care." },
  { id: "parkinsons", name: "Parkinson's & Movement Disorders", desc: "Expert assessment, medicine refinement, physical therapy planning, and deep brain stimulation evaluation." },
  { id: "neuropathy", name: "Peripheral Neuropathy & Myopathy", desc: "Expert diagnosis of nerve numbness, tingling, chronic muscle weakness, and therapeutic interventions." },
  { id: "child-neuro", name: "Pediatric Neurology", desc: "Childhood headache, neurodevelopmental monitoring, learning delays, and early epilepsy control." },
  { id: "memory", name: "Dementia & Memory Disorders", desc: "Thorough cognitive testing, memory preservation therapies, and compassionate Alzheimer's caregiver support." },
  { id: "vertigo", name: "Vertigo & Balance Disorders", desc: "Vestibular therapy, inner-ear diagnostic maneuvers, and fall prevention training." }
];

export const ORTHO_SERVICES = [
  { id: "braces", name: "Metal & Ceramic Braces", desc: "Precision alignment of crowded or crooked teeth with the latest self-ligating brackets for fast, hygienic correction." },
  { id: "aligners", name: "Clear Aligners", desc: "Nearly invisible, custom-molded, comfortable thermoplastic trays tailored to shift your teeth into perfect alignment." },
  { id: "invisalign", name: "Invisalign Elite", desc: "Premium, state-of-the-art smarttrack material transparent aligners from certified international orthodontists." },
  { id: "root-canal", name: "Pain-Free Root Canal", desc: "Single-sitting mechanized endodontic therapy with 3D obturation to comfortably save decay-compromised teeth." },
  { id: "implants", name: "Advanced Dental Implants", desc: "Titanium osteointegrated root replacements crowned with durable zirconium for permanent, lifelike smile restoration." },
  { id: "smile-design", name: "3D Cosmetic Smile Design", desc: "Digital preview, porcelain veneers, and direct composite bonding to design a symmetrical, bright smile." },
  { id: "whitening", name: "Laser Teeth Whitening", desc: "In-office light-accelerated power bleaching that securely lightens teeth by up to 8 shades in under 45 minutes." },
  { id: "wisdom", name: "Painless Wisdom Tooth Extraction", desc: "Surgical and non-surgical atraumatic third-molar removal with optimal local anesthesia and rapid healing." }
];

// Gallery items
export const GALLERY_ITEMS: GalleryItem[] = [
  { id: 1, title: "Orthodontic Smile Design Result", category: "Treatment", imageUrl: "/src/assets/images/gallery_smile_female_1783499251450.jpg" },
  { id: 2, title: "Modern Sterile Operatory Room", category: "Clinic", imageUrl: "/src/assets/images/gallery_treatment_1783499262457.jpg" },
  { id: 3, title: "Post-Treatment Patient Happiness", category: "Treatment", imageUrl: "/src/assets/images/gallery_smile_male_1783499272653.jpg" },
  { id: 4, title: "Advanced Neurology Consultation Room", category: "Clinic", imageUrl: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?q=80&w=600&auto=format&fit=crop" },
  { id: 5, title: "Fully Autoclaved Sterilization Center", category: "Equipment", imageUrl: "https://images.unsplash.com/photo-1516549655169-df83a0774514?q=80&w=600&auto=format&fit=crop" }
];

// Health blogs
export const BLOG_POSTS: BlogPost[] = [
  {
    id: 1,
    title: "Understanding Warning Signs of Stroke: The B.E. F.A.S.T. Rule",
    excerpt: "Recognizing early stroke warning signals immediately can save a life. Learn what each letter of the clinical FAST mnemonic stands for.",
    content: "A stroke is a medical emergency that occurs when blood flow to the brain is interrupted or reduced. When brain cells are deprived of oxygen, they begin to die within minutes. Understanding the warning signs can mean the difference between full recovery and permanent disability. The medical community recommends memorizing the B.E. F.A.S.T. rule:\n\n**B - Balance:** Is there a sudden loss of balance or coordination?\n**E - Eyes:** Is there sudden double vision, blurred vision, or loss of sight in one or both eyes?\n**F - Face:** Ask the person to smile. Does one side of the face droop?\n**A - Arms:** Ask the person to raise both arms. Does one arm drift downward?\n**S - Speech:** Ask the person to repeat a simple sentence. Is their speech slurred, muddled, or hard to understand?\n**T - Time:** Call emergency medical services immediately if any of these signs are observed. Note the exact time symptoms started.\n\nAt Elite Neurocare, Dr. Rajib Dutta guides patient rehabilitation and works to spread clinical awareness regarding stroke prevention, stressing the management of chronic blood pressure, cholesterol, and diabetes.",
    category: "Neurology",
    author: "Dr. Rajib Dutta",
    date: "July 2, 2026",
    readTime: "4 min read",
    imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=600&auto=format&fit=crop",
    slug: "understanding-signs-of-stroke-fast"
  },
  {
    id: 2,
    title: "Clear Aligners vs. Metal Braces: Which is Right for You?",
    excerpt: "Explore the aesthetic, functional, and hygiene-based differences between clear aligners and modern ceramic/metal brackets.",
    content: "Correcting misaligned teeth isn't just about an attractive smile—it also helps with overall bite function, decreases the risk of gum disease, and simplifies dental hygiene. Today, patients have excellent options. Let's compare Clear Aligners (such as Invisalign) and traditional braces:\n\n**1. Aesthetics:** Clear Aligners are virtually invisible, allowing you to undergo treatment without self-consciousness. Ceramic and metal braces are visible, though ceramic options match your natural tooth color nicely.\n\n**2. Removability:** Aligners are completely removable. You take them out to eat, brush, and floss. This means zero dietary restrictions! Traditional braces are fixed, requiring specialized flossers and avoiding sticky or hard foods.\n\n**3. Comfort:** Aligners are smooth, custom-molded medical plastics with no sharp wires. Braces may occasionally cause minor irritation to cheeks and gums.\n\n**4. Compliance:** Since aligners are removable, they require strict discipline. You must wear them 20-22 hours a day. Braces work continuously because they are permanently bonded.\n\nDr. Swatilekha Roy Sarkar recommends a 3D digital scan during your consultation at Elite Orthodontic Centre to map your tooth movements and recommend the optimal mechanical solution for your lifestyle.",
    category: "Orthodontics",
    author: "Dr. Swatilekha Roy Sarkar",
    date: "June 28, 2026",
    readTime: "5 min read",
    imageUrl: "/src/assets/images/gallery_smile_female_1783499251450.jpg",
    slug: "clear-aligners-vs-metal-braces"
  },
  {
    id: 3,
    title: "Chronobiology and Migraines: How Your Sleep Cycle Triggers Headaches",
    excerpt: "Uncover the scientific connection between circadian rhythms, sleep deprivation, and the onset of debilitating migraine episodes.",
    content: "Migraine is not just a standard headache; it is a complex neurological disease characterized by recurrent moderate-to-severe attacks. Recent research highlights a major link between chronobiology—the scientific study of circadian rhythms—and migraine onset.\n\nMany patients notice that sleeping in on weekends, experiencing jetlag, or working irregular shifts triggers intense migraines. This happens because the hypothalamus, the brain's circadian clock regulator, is closely connected to the trigeminal pain pathways. Regular sleep hygiene, consistent waking hours, and reduced screen exposure before bedtime can significantly lower attack frequencies.\n\nConsulting a neurologist like Dr. Rajib Dutta helps differentiate sleep-related headaches from other cranial neuropathies, establishing an evidence-based preventative routine.",
    category: "Neurology",
    author: "Dr. Rajib Dutta",
    date: "June 15, 2026",
    readTime: "6 min read",
    imageUrl: "https://images.unsplash.com/photo-1559757175-5700dde675bc?q=80&w=600&auto=format&fit=crop",
    slug: "chronobiology-and-migraine-sleep-cycle"
  }
];

// Testimonials
export const TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
    name: "Animesh Sen",
    role: "Stroke Recovery Patient",
    rating: 5,
    text: "Dr. Rajib Dutta is a lifesaver. Following my minor stroke, his precise diagnosis and rehabilitation guide restored my hand coordination. His approach is incredibly supportive and professional.",
    date: "June 25, 2026"
  },
  {
    id: 2,
    name: "Priyanjana Ray",
    role: "Invisalign Graduate",
    rating: 5,
    text: "My orthodontic treatment with Dr. Swatilekha Roy Sarkar has been fantastic. My teeth are perfectly straight and the clear aligners were so comfortable. The clinic's environment is pristine and hygienic.",
    date: "May 18, 2026"
  },
  {
    id: 3,
    name: "Sudip K. Bhowmik",
    role: "Chronic Migraine Patient",
    rating: 5,
    text: "I suffered from debilitating migraines for 8 years. Dr. Dutta's prophylactic treatment and lifestyle modifications decreased my attacks from 15 per month to almost zero. Truly outstanding!",
    date: "April 10, 2026"
  }
];

// FAQs
export const FAQS = [
  { q: "What is the consultation fee, and is it separate for both departments?", a: "Yes, each department operates independently. Dr. Rajib Dutta's neurology consultation fee is ₹700, and Dr. Swatilekha Roy Sarkar's orthodontics consultation fee is ₹300. Each doctor manages bookings and treatments independently." },
  { q: "How can I book a prioritized consultation slot?", a: "You can use our secure online booking wizard to check available slot timings for tomorrow onwards and instantly register your appointment request." },
  { q: "Are dental clear aligners completely pain-free?", a: "Clear aligners are highly comfortable since they have no wires or metallic edges. You may feel a slight, healthy pressure during the first 1-2 days of a new tray, which indicates your teeth are safely shifting." },
  { q: "How do I make a payment securely online?", a: "Our booking wizard calculates verified fees on our secure platform. You can choose to pay securely using any UPI app or pay via Cash/Card directly at our reception desk upon arrival." }
];
