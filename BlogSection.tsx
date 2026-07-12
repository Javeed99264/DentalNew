import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Calendar, Clock, ArrowRight, BookOpen, ChevronRight, X } from 'lucide-react';
import { BLOG_POSTS } from '../data';
import { BlogPost } from '../types';

export default function BlogSection() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Neurology' | 'Orthodontics'>('All');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  // Filter posts
  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const categories: ('All' | 'Neurology' | 'Orthodontics')[] = [
    'All', 'Neurology', 'Orthodontics'
  ];

  return (
    <section className="py-20 bg-white" id="blog">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
            Medical Insights & Articles
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight leading-tight">
            Elite Clinical Knowledge Hub
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed max-w-2xl mx-auto">
            Explore peer-reviewed health guides, sleep sciences, stroke care timelines, and cosmetic smile transformation tips written directly by our senior doctors.
          </p>
        </div>

        {/* Controls Layout: Category Pills + Search Box */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-10 pb-6 border-b border-slate-100">
          <div className="flex gap-2 flex-wrap justify-center">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                  selectedCategory === cat 
                    ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/15'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Search medical articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-xs font-semibold focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-50 transition-all bg-slate-50/50"
            />
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          </div>
        </div>

        {/* Blog Post List Grid */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-2 animate-bounce" />
            <p className="font-bold text-slate-700">No medical articles match your filters.</p>
            <p className="text-xs mt-1">Please try modifying your keywords or category selection.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {filteredPosts.map(post => (
              <motion.article 
                key={post.id}
                layout
                className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-xl hover:border-slate-200/80 transition-all group"
              >
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img 
                    src={post.imageUrl} 
                    alt={post.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute top-4 left-4 px-2.5 py-1 rounded-md bg-white/90 backdrop-blur-md text-[10px] font-bold text-teal-800 uppercase tracking-wider shadow-sm">
                    {post.category}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 font-bold">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {post.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {post.readTime}
                      </span>
                    </div>

                    <h3 className="font-serif font-bold text-slate-800 text-lg group-hover:text-teal-700 transition-colors line-clamp-2">
                      {post.title}
                    </h3>

                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100/80 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">By {post.author}</span>
                    <button
                      onClick={() => setSelectedPost(post)}
                      className="flex items-center gap-1 text-xs font-bold text-teal-600 group-hover:text-teal-700 group-hover:underline transition-colors cursor-pointer"
                    >
                      <span>Read Article</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {/* Read Article Fullscreen Modal */}
        <AnimatePresence>
          {selectedPost && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                className="w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100"
              >
                {/* Image Header */}
                <div className="relative h-60 bg-slate-100">
                  <img 
                    src={selectedPost.imageUrl} 
                    alt={selectedPost.title} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <button 
                    onClick={() => setSelectedPost(null)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-md transition-colors border border-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-6 left-6 right-6 text-white space-y-1">
                    <span className="px-2 py-0.5 rounded-md bg-teal-600 text-[10px] font-bold uppercase tracking-wider">
                      {selectedPost.category}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-serif font-bold leading-snug drop-shadow-sm mt-1">
                      {selectedPost.title}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6 sm:p-8 overflow-y-auto max-h-[50vh] space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-100 pb-4">
                    <span className="font-bold">Author: {selectedPost.author}</span>
                    <span className="flex items-center gap-1 font-semibold">
                      <Calendar className="w-3.5 h-3.5" /> {selectedPost.date} &bull; {selectedPost.readTime}
                    </span>
                  </div>

                  <div className="text-slate-600 text-sm leading-relaxed whitespace-pre-line font-medium">
                    {selectedPost.content}
                  </div>
                </div>

                {/* Footer close */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 text-right">
                  <button
                    onClick={() => setSelectedPost(null)}
                    className="px-6 py-2 rounded-xl bg-slate-800 hover:bg-slate-950 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Close Article
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
}
