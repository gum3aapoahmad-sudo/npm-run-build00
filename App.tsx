
import React, { useState, useRef, useEffect } from 'react';
import { EditingMode, ImageState, GalleryItem } from './types';
import { FASHION_PRESETS } from './constants';
import { processImage } from './services/geminiService';

const App: React.FC = () => {
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    edited: null,
    isProcessing: false,
    error: null,
  });
  const [mode, setMode] = useState<EditingMode>(EditingMode.STANDARD);
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(FASHION_PRESETS[0].id);
  const [showCamera, setShowCamera] = useState(false);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [userName, setUserName] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [sharePreview, setSharePreview] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (typeof window !== 'undefined' && window.aistudio?.hasSelectedApiKey) {
        try {
          const selected = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(selected);
        } catch (e) {
          console.error("Error checking API key", e);
        }
      }
    };
    checkKey();
    const interval = setInterval(checkKey, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const initialItems: GalleryItem[] = [
      {
        id: '1',
        url: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80',
        userName: 'نانو كرييتيف',
        date: '٢٠٢٥/٠١/١٠',
        likes: 1240
      },
      {
        id: '2',
        url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=400&q=80',
        userName: 'استوديو بنانو',
        date: '٢٠٢٥/٠١/١٢',
        likes: 856
      }
    ];
    setGallery(initialItems);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageState({
          original: event.target?.result as string,
          edited: null,
          isProcessing: false,
          error: null
        });
        setShowCamera(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setImageState(prev => ({ ...prev, error: "فشل الوصول إلى الكاميرا. يرجى التحقق من الأذونات." }));
      setShowCamera(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        setImageState({
          original: dataUrl,
          edited: null,
          isProcessing: false,
          error: null
        });
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const cropToSquare = () => {
    if (!imageState.original) return;
    const img = new Image();
    img.src = imageState.original;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = Math.min(img.width, img.height);
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const xOffset = (img.width - size) / 2;
        const yOffset = (img.height - size) / 2;
        ctx.drawImage(img, xOffset, yOffset, size, size, 0, 0, size, size);
        const croppedDataUrl = canvas.toDataURL('image/png');
        setImageState(prev => ({
          ...prev,
          original: croppedDataUrl,
          edited: null
        }));
      }
    };
  };

  const handleManageKey = async () => {
    if (window.aistudio?.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setHasApiKey(true);
        setShowSettingsModal(false);
      } catch (err) {
        console.error("API Key selection error:", err);
      }
    }
  };

  const checkAndRun = async () => {
    if (mode === EditingMode.PROFESSIONAL) {
      const hasKey = window.aistudio?.hasSelectedApiKey ? await window.aistudio.hasSelectedApiKey() : false;
      if (!hasKey) {
        setShowSettingsModal(true);
        return;
      }
    }
    handleProcess();
  };

  const handleProcess = async () => {
    if (!imageState.original) return;
    setImageState(prev => ({ ...prev, isProcessing: true, error: null }));
    const activePreset = FASHION_PRESETS.find(p => p.id === selectedPresetId);
    const finalPrompt = customPrompt.trim() || activePreset?.prompt || FASHION_PRESETS[0].prompt;

    try {
      const result = await processImage(imageState.original, finalPrompt, mode);
      setImageState(prev => ({ ...prev, edited: result, isProcessing: false }));
    } catch (err: any) {
      if (err.message === "AUTH_REQUIRED") {
        setShowSettingsModal(true);
        setImageState(prev => ({ ...prev, isProcessing: false, error: "يتطلب الوضع الاحترافي مفتاح API مدفوع." }));
      } else {
        setImageState(prev => ({ ...prev, error: "حدث خطأ أثناء المعالجة. يرجى التحقق من مفتاح API أو المحاولة لاحقاً.", isProcessing: false }));
      }
    }
  };

  const downloadImage = () => {
    if (!imageState.edited) return;
    const link = document.createElement('a');
    link.href = imageState.edited;
    link.download = `nano-banana-luxury-${Date.now()}.png`;
    link.click();
  };

  const shareToGallery = () => {
    if (!imageState.edited) return;
    setSharePreview(imageState.edited);
    setShowUploadModal(true);
  };

  const confirmUpload = () => {
    const finalImageUrl = sharePreview || imageState.edited;
    if (!finalImageUrl) {
        setShowUploadModal(false);
        return;
    }
    const newItem: GalleryItem = {
      id: Date.now().toString(),
      url: finalImageUrl,
      userName: userName.trim() || 'مبدع نانو',
      date: new Date().toLocaleDateString('ar-SA'),
      likes: 0
    };
    setGallery(prev => [newItem, ...prev]);
    setShowUploadModal(false);
    setUserName('');
    setSharePreview(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#020617] font-sans text-slate-100 selection:bg-amber-500/30 overflow-x-hidden">
      <header className="sticky top-0 z-50 glass-panel px-6 py-4 flex items-center justify-between border-b border-slate-900 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 gold-gradient rounded-2xl flex items-center justify-center text-slate-950 font-bold text-4xl luxury-font shadow-lg shadow-amber-500/30 relative overflow-hidden group">
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
            N
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tighter luxury-font">نانو بنانو</h1>
            <div className="flex items-center gap-2">
               <span className="text-[10px] text-amber-500 uppercase tracking-widest font-bold">NANO BANANA ELITE</span>
               <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[8px] rounded-full border border-amber-500/20 font-bold">PREMIUM EDITION</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 lg:gap-6">
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 shadow-inner">
            <button
              onClick={() => setMode(EditingMode.STANDARD)}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${mode === EditingMode.STANDARD ? 'bg-slate-800 text-white shadow-xl border border-slate-700' : 'text-slate-500 hover:text-slate-300'}`}
            >
              الوضع السريع
            </button>
            <button
              onClick={() => setMode(EditingMode.PROFESSIONAL)}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${mode === EditingMode.PROFESSIONAL ? 'gold-gradient text-slate-950 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}
            >
              {mode === EditingMode.PROFESSIONAL && <span className="animate-pulse">✨</span>}
              الوضع الاحترافي
            </button>
          </nav>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSettingsModal(true)}
              className={`p-3 rounded-full transition-all active:scale-95 border ${hasApiKey ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 shadow-lg shadow-emerald-500/10' : 'bg-slate-900 text-slate-300 border-slate-800'}`}
              title="إعدادات المفتاح"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
              </svg>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-8 py-3 bg-white text-slate-950 rounded-full font-bold hover:bg-slate-200 transition-all active:scale-95 flex items-center gap-3 shadow-2xl shadow-white/5 group"
            >
              <span className="hidden sm:inline text-sm">رفع صورة</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-y-0.5 transition-transform" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          <input type="file" id="mainFileInput" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-[#010409]">
        <aside className="w-full lg:w-[420px] glass-panel lg:border-l border-slate-900 p-8 flex flex-col gap-8 overflow-y-auto z-40 custom-scrollbar">
          <div className="space-y-8">
            <div>
              <div className="flex items-center justify-between mb-5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] block">مجموعة الحملات الحصرية</label>
                <span className="bg-amber-500/10 text-amber-500 text-[8px] font-bold px-2 py-0.5 rounded border border-amber-500/20">ELITE</span>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {FASHION_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setCustomPrompt('');
                    }}
                    className={`group relative flex items-center gap-5 p-6 rounded-[32px] border transition-all duration-500 text-right ${
                      selectedPresetId === preset.id && !customPrompt
                        ? 'border-amber-500/60 bg-amber-500/10 shadow-2xl shadow-amber-500/5 translate-x-1'
                        : 'border-slate-800 bg-slate-900/40 hover:border-slate-600 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl transition-all duration-500 ${selectedPresetId === preset.id ? 'bg-amber-500 text-slate-950 scale-110 rotate-3 shadow-lg shadow-amber-500/20' : 'bg-slate-950 text-slate-600 group-hover:scale-105 group-hover:text-slate-400'}`}>
                      {preset.icon}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className={`font-bold text-base truncate ${selectedPresetId === preset.id ? 'text-amber-500' : 'text-slate-200'}`}>
                        {preset.nameAr}
                      </p>
                      <p className="text-[10px] text-slate-500 luxury-font tracking-wider mt-1 uppercase opacity-70">{preset.name}</p>
                    </div>
                    {selectedPresetId === preset.id && (
                       <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4 block">تخصيص رؤيتك الفنية</label>
              <div className="relative group">
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="وصف إضافي أو تعديلات مخصصة... اترك بصمتك."
                  className="w-full h-44 bg-slate-950/80 border border-slate-800 rounded-[32px] p-6 text-sm focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50 outline-none transition-all placeholder:text-slate-700 resize-none font-light leading-relaxed"
                />
                <div className="absolute bottom-4 left-4 text-[9px] text-slate-600 font-bold uppercase tracking-widest opacity-0 group-focus-within:opacity-100 transition-opacity">
                  Manual Override Active
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto space-y-5">
            {imageState.error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-2xl font-bold flex items-center gap-3 animate-pulse">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                {imageState.error}
              </div>
            )}
            <button
              onClick={checkAndRun}
              disabled={!imageState.original || imageState.isProcessing}
              className="group w-full py-6 gold-gradient text-slate-950 font-bold rounded-[32px] shadow-2xl shadow-amber-500/10 hover:shadow-amber-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-40 disabled:scale-100 flex items-center justify-center gap-4 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              {imageState.isProcessing ? (
                <>
                  <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="tracking-wide">جاري المعالجة الفائقة...</span>
                </>
              ) : (
                <>
                  <span className="tracking-wide">توليد الحملة الإعلانية</span>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </>
              )}
            </button>
            <p className="text-[9px] text-slate-600 text-center font-bold tracking-[0.2em] uppercase">Powered by Nano Banana Pro Series AI</p>
          </div>
        </aside>

        <section className="flex-1 overflow-y-auto bg-black flex flex-col relative custom-scrollbar">
          <div className="flex-1 min-h-[600px] flex items-center justify-center p-8 lg:p-12">
            {showCamera && (
              <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-6 backdrop-blur-3xl animate-in fade-in duration-500">
                <div className="relative w-full max-w-4xl aspect-video rounded-[48px] overflow-hidden border border-amber-500/40 shadow-[0_0_100px_rgba(251,191,36,0.1)] bg-slate-900">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-8">
                    <button onClick={capturePhoto} className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all border-8 border-slate-200/30 group">
                      <div className="w-16 h-16 rounded-full border-4 border-slate-900 group-hover:scale-95 transition-transform" />
                    </button>
                    <button onClick={stopCamera} className="w-24 h-24 bg-red-500/20 backdrop-blur-xl border border-red-500/30 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all text-white hover:bg-red-500/40">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}

            {!imageState.original ? (
              <div className="text-center space-y-12 max-w-3xl animate-in fade-in slide-in-from-bottom-12 duration-1000">
                <div className="relative w-48 h-48 mx-auto">
                   <div className="absolute inset-0 gold-gradient rounded-[56px] blur-3xl opacity-20 animate-pulse"></div>
                   <div className="relative w-full h-full gold-gradient rounded-[56px] flex items-center justify-center text-7xl shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-700">
                      📸
                   </div>
                </div>
                <div className="space-y-6">
                  <h2 className="text-8xl font-bold luxury-font tracking-tighter leading-[0.9]">
                     نانو <br/><span className="text-amber-500 italic">بنانو AI</span>
                  </h2>
                  <p className="text-slate-400 text-xl font-light leading-relaxed max-w-xl mx-auto">
                    حوّل صورك إلى حملات إعلانية عالمية. دقة 4K، رتوش احترافية، وهوية بصرية فاخرة بلمسة واحدة.
                  </p>
                </div>
                <div className="flex flex-wrap gap-8 justify-center">
                   <button onClick={() => fileInputRef.current?.click()} className="px-16 py-6 bg-white text-slate-950 rounded-full font-bold hover:bg-slate-200 transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95 text-lg">ارفع صورتك</button>
                   <button onClick={startCamera} className="px-16 py-6 border border-slate-800 rounded-full font-bold hover:border-amber-500 hover:text-amber-500 transition-all active:scale-95 text-lg">التقط صورة</button>
                </div>
                <div className="pt-12 flex items-center justify-center gap-12 grayscale opacity-40">
                   <span className="luxury-font text-2xl">VOGUE</span>
                   <span className="luxury-font text-2xl">CHANEL</span>
                   <span className="luxury-font text-2xl">DIOR</span>
                   <span className="luxury-font text-2xl">GUCCI</span>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col gap-10 max-w-[1400px] mx-auto animate-in fade-in duration-700">
                <div className="flex-1 flex flex-col lg:flex-row gap-12 min-h-0 items-stretch">
                  <div className="flex-1 flex flex-col group relative">
                    <div className="flex items-center justify-between mb-5 px-6">
                       <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em]">Source Asset</span>
                       <div className="flex gap-5">
                         <button 
                           onClick={cropToSquare}
                           className="flex items-center gap-2 text-[10px] bg-amber-500/5 text-amber-500/80 font-bold px-5 py-2 rounded-full border border-amber-500/10 hover:bg-amber-500/20 transition-all"
                         >
                           <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 14h10a4 4 0 014 4v2"></path></svg>
                           نسبة 1:1
                         </button>
                         <button onClick={() => setImageState({ original: null, edited: null, isProcessing: false, error: null })} className="text-[10px] text-red-500/60 font-bold hover:text-red-500 transition-colors uppercase tracking-widest">Discard</button>
                       </div>
                    </div>
                    <div className="flex-1 rounded-[64px] overflow-hidden border border-slate-900 bg-slate-950/20 group-hover:border-slate-800 transition-all shadow-2xl relative">
                      <img src={imageState.original} alt="Original" className="w-full h-full object-contain" />
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col group relative">
                    <div className="flex items-center justify-between mb-5 px-6">
                       <span className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.3em]">Master Render (4K)</span>
                       <span className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">Nano Pro Engine 3.1</span>
                    </div>
                    <div className="flex-1 rounded-[64px] overflow-hidden border border-amber-500/20 bg-slate-950/40 shadow-[0_0_100px_rgba(251,191,36,0.05)] relative">
                      {imageState.isProcessing && (
                        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-3xl px-12 text-center">
                          <div className="w-40 h-40 relative">
                            <div className="absolute inset-0 border-[12px] border-amber-500/5 rounded-full"></div>
                            <div className="absolute inset-0 border-t-[12px] border-amber-500 rounded-full animate-spin"></div>
                            <div className="absolute inset-6 border-[8px] border-amber-500/5 rounded-full"></div>
                            <div className="absolute inset-6 border-b-[8px] border-amber-500 rounded-full animate-spin-slow"></div>
                            <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold luxury-font text-amber-500">N</div>
                          </div>
                          <div className="mt-16 space-y-4">
                             <p className="text-amber-500 font-bold text-3xl luxury-font tracking-wide">Refining Every Pixel</p>
                             <div className="flex flex-col gap-2">
                                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.4em] animate-pulse">Applying Editorial Retouching</p>
                                <p className="text-slate-700 text-[8px] font-bold uppercase tracking-[0.2em]">High Frequency Detail Enhancement</p>
                             </div>
                          </div>
                        </div>
                      )}
                      {imageState.edited ? (
                        <img src={imageState.edited} alt="AI Result" className="w-full h-full object-contain animate-in fade-in zoom-in-95 duration-1000" />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-800 gap-8 opacity-30">
                           <div className="w-32 h-32 border-4 border-dashed border-slate-800 rounded-full flex items-center justify-center text-5xl animate-spin-slow">✨</div>
                           <p className="luxury-font italic text-2xl tracking-widest">AWAITING TRANSFORMATION</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {imageState.edited && !imageState.isProcessing && (
                  <div className="flex flex-wrap justify-center gap-8 py-10 animate-in slide-in-from-bottom-8 duration-700">
                    <button onClick={downloadImage} className="px-16 py-6 gold-gradient text-slate-950 font-bold rounded-full shadow-2xl flex items-center gap-5 hover:scale-105 active:scale-95 transition-all text-lg group">
                      <span>حفظ النسخة النهائية</span>
                      <svg className="w-7 h-7 group-hover:translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    </button>
                    <button onClick={shareToGallery} className="px-16 py-6 bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-full font-bold hover:bg-slate-800 transition-all flex items-center gap-5 active:scale-95 text-lg group">
                      <span>مشاركة في الكتالوج</span>
                      <span className="text-2xl group-hover:rotate-12 transition-transform">💎</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <section className="bg-[#020617] border-t border-slate-900 p-20">
            <div className="max-w-[1400px] mx-auto">
              <div className="flex flex-col md:flex-row items-end justify-between mb-16 gap-6">
                <div className="space-y-4">
                  <span className="text-amber-500 text-xs font-bold tracking-[0.5em] uppercase block">Elite Creations</span>
                  <h3 className="text-6xl font-bold luxury-font">معرض نانو الفاخر</h3>
                </div>
                <div className="h-px bg-slate-900 flex-1 mx-12 hidden md:block"></div>
                <p className="text-slate-500 text-sm font-light max-w-xs text-right leading-relaxed">اكتشف أحدث الأعمال التي تم إنتاجها باستخدام محرك نانو بنانو الفائق.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                {gallery.map((item) => (
                  <div key={item.id} className="group relative bg-slate-900 rounded-[56px] overflow-hidden border border-slate-900 hover:border-amber-500/40 transition-all duration-700 hover:-translate-y-4 shadow-2xl">
                    <img src={item.url} alt="Gallery" className="aspect-[3/4] w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-90"></div>
                    <div className="absolute inset-x-0 bottom-0 p-10 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                      <div className="flex items-center justify-between">
                         <div className="space-y-2">
                           <p className="text-sm font-bold text-slate-100 tracking-tight">{item.userName}</p>
                           <p className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.3em]">{item.date}</p>
                         </div>
                         <div className="flex items-center gap-3 text-sm font-bold text-amber-500 bg-amber-500/10 px-4 py-2 rounded-full border border-amber-500/20">
                           <span className="text-base">💎</span> {item.likes}
                         </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </section>
      </main>

      {showSettingsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/98 backdrop-blur-3xl animate-in fade-in duration-500">
           <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-[72px] p-16 shadow-[0_0_100px_rgba(0,0,0,0.5)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 gold-gradient"></div>
              <button onClick={() => setShowSettingsModal(false)} className="absolute top-12 left-12 text-slate-500 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              <div className="text-center mb-12">
                 <div className="w-24 h-24 bg-amber-500/5 text-amber-500 rounded-[32px] flex items-center justify-center text-5xl mx-auto mb-10 shadow-inner border border-amber-500/10">🍌</div>
                 <h4 className="text-4xl font-bold luxury-font mb-6 tracking-tight">إعدادات النخبة</h4>
                 <p className="text-slate-400 text-lg max-w-md mx-auto leading-relaxed font-light italic">"الوصول إلى القمة يتطلب المفتاح الصحيح."</p>
                 <p className="text-slate-600 text-sm mt-4">يتطلب الوضع الاحترافي ربط حساب مفتاح API مدفوع لتشغيل محرك نانو الفائق.</p>
              </div>
              <div className="space-y-6">
                  <button onClick={handleManageKey} className="w-full py-6 gold-gradient text-slate-950 font-bold rounded-[32px] shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all text-xl">ربط مفتاح API جديد</button>
                  <button onClick={() => setShowSettingsModal(false)} className="w-full py-6 bg-slate-800/50 text-slate-400 font-bold rounded-[32px] border border-slate-700 hover:bg-slate-800 transition-all text-lg">الاستمرار في الوضع الأساسي</button>
              </div>
              <div className="mt-10 text-center">
                 <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-amber-500/60 hover:text-amber-500 text-xs font-bold uppercase tracking-widest transition-colors">دليل تفعيل الفوترة والخدمات المدفوعة</a>
              </div>
           </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/98 backdrop-blur-3xl animate-in fade-in duration-500">
           <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-[72px] p-16 shadow-2xl">
              <div className="text-center mb-12">
                 <h4 className="text-4xl font-bold luxury-font mb-4 tracking-tight">مشاركة التحفة</h4>
                 <p className="text-slate-500 text-[10px] uppercase tracking-[0.5em] font-bold">Presenting your work to the community</p>
              </div>
              <div className="space-y-10">
                 <div className="aspect-[3/4] w-56 mx-auto rounded-[48px] overflow-hidden border-4 border-amber-500/10 bg-slate-950 relative shadow-2xl ring-1 ring-amber-500/20">
                    {sharePreview && <img src={sharePreview} alt="Preview" className="w-full h-full object-cover" />}
                 </div>
                 <div className="space-y-4">
                     <label className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.4em] px-4 block">توقيع المبدع</label>
                     <input 
                        type="text" 
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="أدخل اسمك أو علامتك التجارية..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-[32px] p-6 text-base focus:border-amber-500/40 outline-none transition-all placeholder:text-slate-800 font-light"
                     />
                 </div>
                 <div className="flex gap-6">
                    <button onClick={confirmUpload} className="flex-1 py-6 gold-gradient text-slate-950 font-bold rounded-[32px] shadow-2xl hover:scale-105 transition-all text-xl">نشر الآن</button>
                    <button onClick={() => setShowUploadModal(false)} className="px-10 py-6 bg-slate-800/50 text-slate-500 font-bold rounded-[32px] border border-slate-700 hover:text-slate-300 transition-colors">إلغاء</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      <footer className="py-20 px-12 border-t border-slate-950 bg-black text-center space-y-10">
        <div className="flex items-center justify-center gap-6 grayscale opacity-20">
            <div className="h-px w-20 bg-slate-800"></div>
            <div className="luxury-font text-3xl text-white">NANO BANANA</div>
            <div className="h-px w-20 bg-slate-800"></div>
        </div>
        <div className="space-y-4">
           <p className="text-slate-600 text-[10px] font-bold uppercase tracking-[0.6em]">The World's Most Advanced AI Fashion Editorial System</p>
           <p className="text-slate-700 text-[9px] font-bold tracking-[0.3em] uppercase">© {new Date().getFullYear()} NANO BANANA ELITE | GLOBAL RIGHTS RESERVED</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
