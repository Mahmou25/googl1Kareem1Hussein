import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateSignature } from './cryptoUtils';

interface EmailSettingsPageProps {
    appSecurityKey: string;
    setToastMessage: (message: string) => void;
}

const EmailSettingsPage: React.FC<EmailSettingsPageProps> = ({ appSecurityKey, setToastMessage }) => {
    const navigate = useNavigate();
    const [twoFactorSettings, setTwoFactorSettings] = useState({
        enabled: false,
        email: '',
        serviceID: '',
        templateID: '',
        publicKey: ''
    });

    useEffect(() => {
        const raw = localStorage.getItem('twoFactorSettings');
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                setTwoFactorSettings(prev => ({
                    ...prev,
                    ...parsed
                }));
            } catch (e) {
                console.error("Failed to parse twoFactorSettings", e);
            }
        }
    }, []);

    const handleSave = async () => {
        const trimmedSettings = {
            ...twoFactorSettings,
            serviceID: twoFactorSettings.serviceID.trim(),
            templateID: twoFactorSettings.templateID.trim(),
            publicKey: twoFactorSettings.publicKey.trim()
        };

        // Standardized Fallback Key (Synced with SecurityLock and DataManagementPage)
        const effectiveSecurityKey = appSecurityKey?.trim() || 'SALES-SYSTEM-SECURE-KEY-V1-2024';

        const signature = await generateSignature(trimmedSettings, effectiveSecurityKey);
        const signedSettings = { ...trimmedSettings, integritySignature: signature };
        
        localStorage.setItem('twoFactorSettings', JSON.stringify(signedSettings));
        setToastMessage("تم حفظ إعدادات EmailJS بنجاح.");
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8 py-8">
            <div className="flex items-center gap-4">
                <button 
                    onClick={() => navigate('/')}
                    className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </button>
                <h1 className="text-3xl font-bold text-cyan-400">إعدادات سيرفر البريد (EmailJS)</h1>
            </div>

            <div className="bg-slate-800 rounded-lg shadow-xl p-8 space-y-6 border border-cyan-500/20">
                <div className="space-y-4">
                    <div className="bg-amber-900/20 border border-amber-500/30 p-4 rounded-lg">
                        <p className="text-amber-400 text-sm flex items-start gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            يمكنك تعديل مفاتيح الربط هنا في حال انتهاء الحد المجاني لحساب EmailJS الخاص بك. هذه الصفحة غير محمية بكلمة مرور لتسهيل الوصول إليها عند الضرورة.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-slate-300">EmailJS Public Key</label>
                            <input
                                type="text"
                                placeholder="أدخل الـ Public Key هنا"
                                value={twoFactorSettings.publicKey}
                                onChange={(e) => setTwoFactorSettings(prev => ({ ...prev, publicKey: e.target.value }))}
                                className="w-full p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none text-cyan-100 font-mono transition-all"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-slate-300">EmailJS Service ID</label>
                            <input
                                type="text"
                                placeholder="أدخل الـ Service ID هنا"
                                value={twoFactorSettings.serviceID}
                                onChange={(e) => setTwoFactorSettings(prev => ({ ...prev, serviceID: e.target.value }))}
                                className="w-full p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none text-cyan-100 font-mono transition-all"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-slate-300">EmailJS Template ID</label>
                            <input
                                type="text"
                                placeholder="أدخل الـ Template ID هنا"
                                value={twoFactorSettings.templateID}
                                onChange={(e) => setTwoFactorSettings(prev => ({ ...prev, templateID: e.target.value }))}
                                className="w-full p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none text-cyan-100 font-mono transition-all"
                            />
                        </div>
                    </div>
                </div>

                <div className="pt-4">
                    <button
                        onClick={handleSave}
                        className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-4 px-6 rounded-lg transition-all shadow-lg shadow-cyan-900/20 active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                        </svg>
                        حفظ إعدادات الربط
                    </button>
                </div>
            </div>

            <div className="text-center">
                <button 
                    onClick={() => navigate('/')}
                    className="text-slate-500 hover:text-slate-300 text-sm transition-colors"
                >
                    العودة للرئيسية
                </button>
            </div>
        </div>
    );
};

export default EmailSettingsPage;
