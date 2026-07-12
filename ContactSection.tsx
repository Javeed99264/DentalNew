import React from 'react';
import { Phone, Mail, Clock, MapPin, ExternalLink, Calendar } from 'lucide-react';
import { CLINIC_INFO } from '../data';

export default function ContactSection() {
  const exactLocationUrl = "https://www.google.com/maps/search/?api=1&query=Elite+Neurocare+%26+Orthodontic+Centre,+Opposite+Sadar+Govt.+High+School,+Cooch+Behar";
  const mapEmbedUrl = "https://maps.google.com/maps?q=Elite%20Neurocare%20%26%20Orthodontic%20Centre,%20Opposite%20Sadar%20Govt.%20High%20School,%20Cooch%20Behar&t=&z=16&ie=UTF8&iwloc=&output=embed";

  return (
    <section className="py-20 bg-white" id="contact">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
            Contact Coordinate Desk
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight leading-tight">
            Reach Our Specialist Clinic
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed max-w-xl mx-auto">
            Get in touch or visit us. We are located right in the heart of Cooch Behar with ample parking and accessibility support.
          </p>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          
          {/* Column 1: Info Cards (5 cols) */}
          <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
            
            <div className="space-y-4">
              {/* Address card */}
              <div className="p-5 rounded-3xl border border-slate-100 bg-slate-50/50 flex gap-4">
                <div 
                  className="p-3 bg-teal-100 text-teal-700 rounded-2xl h-max cursor-pointer hover:bg-teal-200 transition-colors"
                  onClick={() => window.open(exactLocationUrl, '_blank')}
                  title="Open exact location in Google Maps"
                >
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">Clinic Address</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    {CLINIC_INFO.address}
                  </p>
                  <a 
                    href={exactLocationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline pt-1.5"
                  >
                    <span>Open in Google Maps App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Contact speed cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-2">
                  <div className="w-10 h-10 bg-teal-100 text-teal-700 rounded-xl flex items-center justify-center">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Phone & WhatsApp</h4>
                    <p className="text-[11px] font-bold text-teal-600 mt-1">{CLINIC_INFO.phoneDisplay}</p>
                    <a 
                      href={`https://wa.me/917411715672?text=Hello%20Elite%20Clinic,%20I'd%20like%20to%20enquire%20about%20a%20consultation.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-bold text-green-600 hover:underline block mt-0.5"
                    >
                      Instant WhatsApp Chat
                    </a>
                  </div>
                </div>

                <div className="p-5 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-2">
                  <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Email Address</h4>
                    <p className="text-[11px] font-bold text-blue-600 mt-1">{CLINIC_INFO.email}</p>
                    <p className="text-[10px] text-slate-400">Response within 24 hours</p>
                  </div>
                </div>
              </div>

              {/* Booking Assist card */}
              <div className="p-4 bg-teal-50 border border-teal-100 rounded-3xl flex items-center justify-between">
                <div className="flex gap-3">
                  <span className="relative flex h-3 w-3 mt-1">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-teal-900">Clinical Booking Desk</h4>
                    <p className="text-[11px] text-teal-700 mt-0.5">Instant booking slot support & general enquiries.</p>
                  </div>
                </div>
                <a 
                  href={`tel:${CLINIC_INFO.phone}`}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-teal-600/10 whitespace-nowrap"
                >
                  Call Now
                </a>
              </div>
            </div>

          </div>

          {/* Column 2: Maps Widget (7 cols) */}
          <div className="lg:col-span-7 h-96 lg:h-auto rounded-3xl overflow-hidden border border-slate-100 shadow-sm relative">
            <iframe
              src={mapEmbedUrl}
              className="w-full h-full border-0"
              allowFullScreen={false}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Elite Neurocare Location Map"
            />
          </div>

        </div>

      </div>
    </section>
  );
}
