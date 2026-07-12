import React, { useEffect } from 'react';
import { CLINIC_INFO, DOCTORS, FAQS } from '../data';

export default function SEOConfig() {
  useEffect(() => {
    // 1. Set standard page titles and meta-description tags
    document.title = "Elite Neurocare & Orthodontic Centre";
    
    const setMetaTag = (name: string, value: string, isProperty = false) => {
      const attr = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attr}="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attr, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', value);
    };

    setMetaTag('description', 'Elite Neurocare & Orthodontic Centre in Cooch Behar offers advanced neurology treatments by Dr. Rajib Dutta and orthodontic smile design by Dr. Swatilekha Roy Sarkar.');
    setMetaTag('keywords', 'Neurologist Cooch Behar, Braces Cooch Behar, Invisalign West Bengal, Dr Rajib Dutta, Dr Swatilekha Roy Sarkar, Stroke Clinic, Dental Implant, Clear Aligners');
    setMetaTag('author', 'Elite Neurocare');
    
    // Open Graph / Facebook
    setMetaTag('og:type', 'website', true);
    setMetaTag('og:title', 'Elite Neurocare & Orthodontic Centre | Advanced Clinic', true);
    setMetaTag('og:description', 'Book instant consultations with premier stroke/neurology and dental/orthodontic specialists.', true);
    setMetaTag('og:url', window.location.href, true);
    setMetaTag('og:image', 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?q=80&w=1200&auto=format&fit=crop', true);

    // Twitter
    setMetaTag('twitter:card', 'summary_large_image');
    setMetaTag('twitter:title', 'Elite Neurocare & Orthodontic Centre');
    setMetaTag('twitter:description', 'Advanced Neurology and Modern Smile Transformation in West Bengal.');
    
    // 2. Inject Rich Schema.org Structured Data
    const injectSchema = (id: string, json: object) => {
      let script = document.getElementById(id) as HTMLScriptElement;
      if (!script) {
        script = document.createElement('script');
        script.id = id;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.text = JSON.stringify(json, null, 2);
    };

    // MedicalClinic & LocalBusiness Schema
    const clinicSchema = {
      "@context": "https://schema.org",
      "@type": "MedicalClinic",
      "name": CLINIC_INFO.name,
      "alternateName": "Elite Neurocare",
      "description": CLINIC_INFO.tagline,
      "url": window.location.origin,
      "logo": "https://images.unsplash.com/photo-1516549655169-df83a0774514?q=80&w=200&auto=format&fit=crop",
      "telephone": CLINIC_INFO.phone,
      "email": CLINIC_INFO.email,
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Building No 5, Opposite Sadar Gov. High School, Temple Street Bye Lane, Bazar",
        "addressLocality": "Cooch Behar",
        "addressRegion": "West Bengal",
        "postalCode": "736101",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "26.3235",
        "longitude": "89.4442"
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Thursday", "Friday"],
          "opens": "15:00",
          "closes": "20:00"
        },
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": "Wednesday",
          "opens": "10:00",
          "closes": "20:00"
        }
      ],
      "medicalSpecialty": [
        "Neurology",
        "Orthodontics",
        "Dentistry"
      ]
    };

    // Doctor Schema for Dr. Rajib Dutta
    const drDuttaSchema = {
      "@context": "https://schema.org",
      "@type": "Physician",
      "name": DOCTORS[0].name,
      "medicalSpecialty": "Neurology",
      "telephone": CLINIC_INFO.phone,
      "address": clinicSchema.address,
      "award": DOCTORS[0].awards.join(", "),
      "memberOf": DOCTORS[0].memberships.map(m => ({ "@type": "MedicalOrganization", "name": m }))
    };

    // Doctor Schema for Dr. Swatilekha Roy Sarkar
    const drSwatilekhaSchema = {
      "@context": "https://schema.org",
      "@type": "Dentist",
      "name": DOCTORS[1].name,
      "medicalSpecialty": "Orthodontics",
      "telephone": CLINIC_INFO.phone,
      "address": clinicSchema.address,
      "award": DOCTORS[1].awards.join(", "),
      "memberOf": DOCTORS[1].memberships.map(m => ({ "@type": "MedicalOrganization", "name": m }))
    };

    // FAQ Schema
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": FAQS.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.a
        }
      }))
    };

    injectSchema('schema-clinic', clinicSchema);
    injectSchema('schema-dr-dutta', drDuttaSchema);
    injectSchema('schema-dr-swatilekha', drSwatilekhaSchema);
    injectSchema('schema-faq', faqSchema);

    return () => {
      // Cleanup schemas if needed on unmount
      const ids = ['schema-clinic', 'schema-dr-dutta', 'schema-dr-swatilekha', 'schema-faq'];
      ids.forEach(id => {
        document.getElementById(id)?.remove();
      });
    };
  }, []);

  return null;
}
