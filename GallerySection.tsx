import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, X, ZoomIn } from 'lucide-react';

const GALLERY_ITEMS = [
  {
    id: 1,
    title: "Neurology Specialist Wing",
    category: "Neurology Clinic" as const,
    imageUrl: "https://raw.githubusercontent.com/karsan6854-cpu/Pic/dcd3eeb14718c5623b2b718c3c32dd3c906fbf08/neurology-clinic-01.png"
  },
  {
    id: 2,
    title: "Orthodontic smile design & operatory",
    category: "Orthodontic Clinic" as const,
    imageUrl: "https://raw.githubusercontent.com/karsan6854-cpu/Pic/dcd3eeb14718c5623b2b718c3c32dd3c906fbf08/orthodontic-clinic-01.png"
  },
  {
    id: 3,
    title: "Sterile procedure setup & treatments",
    category: "Treatments" as const,
    imageUrl: "https://raw.githubusercontent.com/karsan6854-cpu/Pic/dcd3eeb14718c5623b2b718c3c32dd3c906fbf08/file_00000000d00071f6bb2bf93799617d2d.png"
  }
];

export default function GallerySection() {
  const [activeTab, setActiveTab] = useState<'All' | 'Neurology Clinic' | 'Orthodontic Clinic' | 'Treatments'>('All');
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  const filteredItems = activeTab === 'All' 
    ? GALLERY_ITEMS 
    : GALLERY_ITEMS.filter(item => item.category === activeTab);

  const tabs: ('All' | 'Neurology Clinic' | 'Orthodontic Clinic' | 'Treatments')[] = [
    'All', 'Neurology Clinic', 'Orthodontic Clinic', 'Treatments'
  ];

  return (
    <section className="py-20 bg-slate-50" id="gallery">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
          <span className="px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
            Clinic Infrastructure
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight leading-tight">
            Advanced Clinical Gallery
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed max-w-xl mx-auto">
            Take a visual tour of our modern state-of-the-art neurology consult rooms, digital sterile orthodontics bays, and authentic treatment outcomes.
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex gap-2.5 justify-center flex-wrap mb-10">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                activeTab === tab 
                  ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/15'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Grid Container */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredItems.map(item => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
                className="relative h-64 rounded-3xl overflow-hidden border border-slate-100 shadow-sm bg-white group cursor-pointer"
                onClick={() => setSelectedImg(item.imageUrl)}
              >
                <img 
                  src={item.imageUrl} 
                  alt={item.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                
                {/* Overlay Hover Effect */}
                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-6">
                  <div className="self-end p-2 rounded-full bg-white/25 backdrop-blur-md text-white border border-white/10">
                    <ZoomIn className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-teal-300 bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-800">
                      {item.category}
                    </span>
                    <h4 className="text-white font-bold text-sm mt-1.5 drop-shadow-sm">
                      {item.title}
                    </h4>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Dynamic Lightbox Modal */}
        <AnimatePresence>
          {selectedImg && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative max-w-4xl max-h-[90vh] bg-transparent rounded-3xl overflow-hidden border border-white/10"
              >
                <img 
                  src={selectedImg} 
                  alt="Clinical Zoom View" 
                  className="max-w-full max-h-[80vh] rounded-2xl object-contain mx-auto"
                  referrerPolicy="no-referrer"
                />
                <button 
                  onClick={() => setSelectedImg(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white backdrop-blur-md border border-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
}
