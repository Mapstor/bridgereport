const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-X717PR12L8').trim();

// Loads GA4 only on the production hostnames. Local dev, CI runs on localhost and Vercel
// previews were counted as visitors (848 users on localhost, Dec 14–16, 2026). The cards under
// /embed stand on other people's pages, whose readers are not visits here.
export const PROD_HOSTS = ['www.bridgereport.org', 'bridgereport.org'];

export default function Analytics() {
  if (!GA_MEASUREMENT_ID) {
    return null;
  }

  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){if(${JSON.stringify(PROD_HOSTS)}.indexOf(location.hostname)<0||location.pathname.indexOf('/embed/')===0)return;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';document.head.appendChild(s);})();`,
      }}
    />
  );
}
