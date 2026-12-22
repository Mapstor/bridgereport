import Script from 'next/script';
import { PROD_HOSTS } from './Analytics';

// Microsoft Clarity — session recordings + heatmaps (project "bridgereport.org").
// Hardcoded ID, same convention as the GA4 tag. Production hostnames only (see Analytics.tsx).
const CLARITY_PROJECT_ID = 'zsvcwas3lp';

export default function Clarity() {
  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`if(${JSON.stringify(PROD_HOSTS)}.indexOf(location.hostname)>=0&&location.pathname.indexOf('/embed/')!==0){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_PROJECT_ID}");
try{var lang=(navigator.language||'').toLowerCase();window.clarity("set","browser_lang",lang);window.clarity("set","english",lang.indexOf('en')===0?"yes":"no");}catch(e){}}`}
    </Script>
  );
}
