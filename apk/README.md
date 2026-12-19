# APK build (Capacitor + GitHub Actions)

## သုံးပုံ
1. ဒီ repo တစ်ခုလုံးကို GitHub ပေါ် push/upload လုပ်ပါ (အရင် repo ကို အစားထိုးပြီး ဖိုင်အသစ်တွေ ထည့်ရင်လည်း ရ)။
2. GitHub → **Actions** tab → **Build APK** → **Run workflow**။
3. ပြီးရင် run ထဲက **recap-studio-apk** artifact ကို download → ဖြေ → `app-debug.apk` ကို install။

Website ဖိုင် (repo root) ကို ပြင်တိုင်း Run workflow ပြန်လုပ်၊ APK အသစ် install ပါ။ Website ကို Vercel မှာ ဆက်သုံးလို့ရတယ် — `apk/` folder က website ကို မထိခိုက်ပါဘူး။

## APK ထဲမှာ ပြင်ထားတာ
- **Download**: blob download ကို native plugin နဲ့ `Downloads/RecapStudio/` ထဲ သိမ်းတယ်
- **Refresh**: စာမျက်နှာထိပ်ကနေ အောက်ဆွဲချ (pull-to-refresh)
- **Notification**: native notification + Render ပြီးရင် (app နောက်ခံမှာဆိုရင်) အကြောင်းကြားတယ်
- `sw.js` ကို APK ထဲမှာ ဆက်သုံးတယ် (COOP/COEP ကို ထည့်ပေးလို့ Nara thread များများ သုံးနိုင်ဖို့)

## မစမ်းရသေးတာ
Android SDK မရှိတဲ့ ပတ်ဝန်းကျင်မှာ ပြင်ဆင်ထားတာမို့ APK build ကို မစမ်းရသေးပါ။ Java plugin နဲ့ workflow မှာ ပထမအကြိမ် error ပေါ်ရင် Actions log ကို ပို့ပါ။
