import type { Metadata } from 'next';
import { PageHead } from '@/components/look/Sheet';
import Link from '@/components/Link';

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy — How BridgeReport Handles Your Data' },
  description: 'Privacy Policy for BridgeReport.org. Learn how we collect, use, and protect your personal information when you visit our website.',
  alternates: {
    canonical: 'https://www.bridgereport.org/privacy',
  },
  openGraph: {
    title: 'Privacy Policy - BridgeReport.org',
    description: 'Privacy Policy for BridgeReport.org. Learn how we collect, use, and protect your personal information when you visit our website.',
    url: 'https://www.bridgereport.org/privacy',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Privacy Policy - BridgeReport.org',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy - BridgeReport.org',
    description: 'Privacy Policy for BridgeReport.org. Learn how we collect, use, and protect your personal information when you visit our website.',
    images: ['/og-image.png'],
  },
};

function PrivacyJsonLd() {
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.bridgereport.org',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Privacy Policy',
        item: 'https://www.bridgereport.org/privacy',
      },
    ],
  };

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': 'https://www.bridgereport.org/privacy',
    name: 'Privacy Policy - BridgeReport.org',
    description: 'Privacy Policy for BridgeReport.org. Learn how we collect, use, and protect your personal information when you visit our website.',
    url: 'https://www.bridgereport.org/privacy',
    dateModified: '2025-04-06',
    inLanguage: 'en-US',
    isPartOf: {
      '@type': 'WebSite',
      name: 'BridgeReport.org',
      url: 'https://www.bridgereport.org',
    },
    about: {
      '@type': 'Thing',
      name: 'Privacy Policy',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
    </>
  );
}

export default function PrivacyPage() {
  const lastUpdated = 'December 16, 2026';

  return (
    <>
      <PrivacyJsonLd />
      <main className="min-h-screen bg-white">
        {/* Hero Section */}
      <PageHead
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }]}
        title={<>Privacy Policy</>}
        lede={
          <p className="m-0">
            Your privacy matters to us. This policy explains how we handle your information. Last updated: {lastUpdated}.
          </p>
        }
      />

      {/* Content */}
      <article className="mx-auto max-w-[1180px] px-6 pb-12 [&>*]:max-w-[860px]">
        {/* Introduction */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Introduction</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              Welcome to BridgeReport.org (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy and being transparent about how we collect, use, and share information when you visit our website at bridgereport.org (the &quot;Website&quot;) and use our services.
            </p>
            <p>
              This Privacy Policy describes our practices regarding personal information we collect through the Website. By accessing or using our Website, you acknowledge that you have read and understood this Privacy Policy. If you do not agree with our practices, please do not use our Website.
            </p>
            <p>
              We encourage you to read this Privacy Policy in its entirety. It applies to all visitors, users, and others who access our Website. This policy may be updated from time to time, and we will notify you of any material changes by posting the new Privacy Policy on this page with an updated revision date.
            </p>
          </div>
        </section>

        {/* Information We Collect */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Information We Collect</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We collect several types of information from and about users of our Website. The types of information we may collect include:
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Information You Provide Directly</h3>
            <p>
              When you contact us via email, submit feedback, or otherwise communicate with us, you may provide us with:
            </p>
            <ul>
              <li>Your name and email address</li>
              <li>The content of your message or inquiry</li>
              <li>Any other information you choose to include in your communication</li>
            </ul>
            <p>
              We only collect personal information that you voluntarily provide to us. We do not require registration or account creation to use the main features of our Website.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Information Collected Automatically</h3>
            <p>
              When you visit our Website, we and our third-party service providers may automatically collect certain information about your device and your visit, including:
            </p>
            <ul>
              <li><strong>Device Information:</strong> Information about your computer, mobile device, or other device used to access the Website, including hardware model, operating system and version, browser type and version, and device identifiers.</li>
              <li><strong>Log Information:</strong> Information about your visit, including the pages you view, the links you click, the date and time of your visit, the duration of your visit, and the referring URL.</li>
              <li><strong>Location Information:</strong> General geographic location based on your IP address. We do not collect precise geolocation data unless you specifically use our &quot;Bridges Near Me&quot; feature and grant permission.</li>
              <li><strong>IP Address:</strong> Your Internet Protocol (IP) address, which may be used to estimate your general location and for security purposes.</li>
            </ul>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Location Data for &quot;Bridges Near Me&quot;</h3>
            <p>
              If you choose to use our &quot;Bridges Near Me&quot; feature, we may request access to your device&apos;s location services. This location data is:
            </p>
            <ul>
              <li>Only collected when you explicitly grant permission through your browser</li>
              <li>Used solely to show you bridges near your current location</li>
              <li>Rounded to two decimal places (about a kilometre) and sent to our server only to look up the bridges within 50 miles; distances are then worked out in your browser</li>
              <li>Not stored by us; like any website, our host keeps standard request logs, which include the rounded position, for a short time</li>
              <li>Not combined with any other personal information</li>
            </ul>
            <p>
              You can deny location access and still use other features of our Website. You can also revoke location permission at any time through your browser settings.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Cookies and Similar Technologies</h3>
            <p>
              The Website sets no cookies of its own. Two analytics services set cookies and similar identifiers in your browser: Google Analytics, to count
              visits and pages, and Microsoft Clarity, to show us where visitors have trouble using a page (both are described below). The Website shows no
              advertising and sets no advertising cookies.
            </p>
            <p>
              You can block or delete cookies in your browser settings; every page works without them.
            </p>
          </div>
        </section>

        {/* How We Use Your Information */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">How We Use Your Information</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We use the information we collect for various purposes, including:
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Providing and Improving Our Services</h3>
            <ul>
              <li>To operate and maintain the Website</li>
              <li>To provide you with the bridge data and information you request</li>
              <li>To respond to your inquiries, comments, and requests</li>
              <li>To analyze usage patterns and improve our Website&apos;s functionality</li>
              <li>To develop new features and services</li>
              <li>To fix technical issues and bugs</li>
            </ul>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Communication</h3>
            <ul>
              <li>To respond to your emails and inquiries</li>
              <li>To send you technical notices, updates, and administrative messages</li>
              <li>To provide information you have requested</li>
            </ul>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Analytics and Research</h3>
            <ul>
              <li>To analyze trends, administer the Website, and gather demographic information</li>
              <li>To understand which pages and features are most popular</li>
              <li>To improve user experience based on aggregated usage patterns</li>
              <li>To measure the effectiveness of our content</li>
            </ul>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Legal and Safety Purposes</h3>
            <ul>
              <li>To comply with applicable laws, regulations, and legal processes</li>
              <li>To protect the rights, privacy, safety, or property of BridgeReport.org, our users, or others</li>
              <li>To detect, prevent, or address fraud, security, or technical issues</li>
              <li>To enforce our Terms of Use</li>
            </ul>
          </div>
        </section>

        {/* How We Share Your Information */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">How We Share Your Information</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We do not sell your personal information. We may share information as follows:
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Service Providers</h3>
            <p>
              We may share information with third-party vendors, consultants, and service providers who perform services on our behalf, such as:
            </p>
            <ul>
              <li><strong>Hosting:</strong> Vercel Inc. hosts and serves the Website and keeps standard request logs</li>
              <li><strong>Analytics:</strong> Google (Google Analytics) and Microsoft (Clarity)</li>
              <li><strong>Maps:</strong> map tiles are loaded from OpenStreetMap&apos;s tile servers</li>
              <li><strong>Email:</strong> our email provider, to receive and answer messages</li>
            </ul>
            <p>
              These service providers are contractually bound to use your information only for the purposes of providing their services to us and in accordance with this Privacy Policy.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Advertising</h3>
            <p>
              The Website shows no advertising at present and shares no information with advertising companies. Before any advertising runs, this policy will
              name the advertising partner, what it collects and how you can refuse it.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Legal Requirements</h3>
            <p>
              We may disclose information if we believe in good faith that such disclosure is necessary to:
            </p>
            <ul>
              <li>Comply with applicable laws, regulations, legal processes, or governmental requests</li>
              <li>Enforce our Terms of Use and other agreements</li>
              <li>Protect the rights, property, or safety of BridgeReport.org, our users, or the public</li>
              <li>Detect, prevent, or address fraud, security, or technical issues</li>
            </ul>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Business Transfers</h3>
            <p>
              If we are involved in a merger, acquisition, financing, reorganization, bankruptcy, or sale of our assets, your information may be transferred as part of that transaction. We will notify you of any change in ownership or uses of your personal information.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Aggregated or De-identified Information</h3>
            <p>
              We may share aggregated or de-identified information that cannot reasonably be used to identify you. For example, we may share statistics about overall Website usage or general trends in bridge conditions without identifying individual users.
            </p>
          </div>
        </section>

        {/* Third-Party Services */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Third-Party Services</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              Our Website may contain links to third-party websites, services, and resources that are not operated by us. We are not responsible for the privacy practices of these third parties. We encourage you to review the privacy policies of any third-party websites you visit.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Google Analytics</h3>
            <p>
              We use Google Analytics to help us understand how visitors interact with our Website. Google Analytics uses cookies to collect information about your use of the Website, including your IP address. This information is transmitted to and stored by Google. Google may use this information to evaluate your use of the Website, compile reports on website activity, and provide other services relating to website activity and internet usage.
            </p>
            <p>
              You can opt out of Google Analytics by installing the Google Analytics Opt-out Browser Add-on, available at <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">tools.google.com/dlpage/gaoptout</a>.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Microsoft Clarity</h3>
            <p>
              We use Microsoft Clarity to see how visitors use the Website, through behavioral metrics, heatmaps and session replays, so we can find and fix pages that are hard to use. Clarity collects usage data with first-party and third-party cookies and similar technologies, and masks text you type into forms. The data is processed by Microsoft, which may also use it to improve its products and advertising. Details are in the <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Microsoft Privacy Statement</a>.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Maps</h3>
            <p>
              Maps on the Website load their background tiles from OpenStreetMap&apos;s tile servers, so your browser sends your IP address to them, as it would
              for any image. See the{' '}
              <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                OpenStreetMap Foundation privacy policy
              </a>
              .
            </p>
          </div>
        </section>

        {/* Data Security */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Data Security</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We implement appropriate technical and organizational measures to protect the information we collect and store. These measures are designed to provide a level of security appropriate to the risk of processing your personal information. Our security measures include:
            </p>
            <ul>
              <li>HTTPS encryption for all Website traffic</li>
              <li>Regular security assessments and updates</li>
              <li>Limited access to personal information on a need-to-know basis</li>
              <li>Secure data storage practices</li>
            </ul>
            <p>
              However, no method of transmission over the Internet or method of electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your information, we cannot guarantee its absolute security. You should take steps to protect the security of your information, such as keeping your devices secure and being cautious about information you share online.
            </p>
          </div>
        </section>

        {/* Data Retention */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Data Retention</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We retain information for as long as necessary to fulfill the purposes for which it was collected, including to satisfy legal, accounting, or reporting requirements. The retention period may vary depending on the context of the processing and our legal obligations.
            </p>
            <ul>
              <li><strong>Contact Information:</strong> We retain email correspondence for as long as reasonably necessary to respond to inquiries and for our records.</li>
              <li><strong>Analytics Data:</strong> Aggregated analytics data is retained indefinitely to analyze long-term trends.</li>
              <li><strong>Cookies:</strong> Cookie retention periods vary by type and purpose. Most cookies expire after the browser session ends or within a specified time period.</li>
            </ul>
            <p>
              When information is no longer needed for the purposes for which it was collected, we will delete or anonymize it in accordance with our data retention practices.
            </p>
          </div>
        </section>

        {/* Your Rights and Choices */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Your Rights and Choices</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              You have several choices regarding the information we collect and how it is used:
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Cookie Preferences</h3>
            <p>
              Most web browsers allow you to manage your cookie preferences. You can set your browser to refuse cookies, delete cookies, or alert you when cookies are being sent. Note that disabling cookies may affect the functionality of our Website.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Location Services</h3>
            <p>
              You can control location access through your browser settings. You can grant, deny, or revoke location permission at any time. Our &quot;Bridges Near Me&quot; feature is optional and works only with your explicit consent.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Do Not Track</h3>
            <p>
              Some browsers have a &quot;Do Not Track&quot; feature that signals to websites that you do not want to have your online activity tracked. Due to the lack of a common standard for interpreting Do Not Track signals, our Website does not currently respond to Do Not Track browser signals.
            </p>

            <h3 className="mb-2 mt-6 font-cond text-[23px] font-bold">Access and Deletion</h3>
            <p>
              If you have provided us with personal information through email or other communication, you may request access to, correction of, or deletion of that information by contacting us at <a href="mailto:info@bridgereport.org" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">info@bridgereport.org</a>. We will respond to your request within a reasonable timeframe.
            </p>
          </div>
        </section>

        {/* California Privacy Rights */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">California Privacy Rights</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              If you are a California resident, you may have additional rights under the California Consumer Privacy Act (CCPA) and the California Privacy Rights Act (CPRA). These rights include:
            </p>
            <ul>
              <li><strong>Right to Know:</strong> You have the right to request information about the categories and specific pieces of personal information we have collected about you, the categories of sources from which the information is collected, the business purposes for collecting or selling the information, and the categories of third parties with whom we share the information.</li>
              <li><strong>Right to Delete:</strong> You have the right to request deletion of personal information we have collected from you, subject to certain exceptions.</li>
              <li><strong>Right to Correct:</strong> You have the right to request correction of inaccurate personal information.</li>
              <li><strong>Right to Opt-Out:</strong> You have the right to opt out of the sale or sharing of your personal information.</li>
              <li><strong>Right to Non-Discrimination:</strong> We will not discriminate against you for exercising any of your privacy rights.</li>
            </ul>
            <p>
              To exercise any of these rights, please contact us at <a href="mailto:info@bridgereport.org" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">info@bridgereport.org</a>. We may need to verify your identity before processing your request.
            </p>
            <p>
              <strong>Notice of Financial Incentive:</strong> We do not offer financial incentives or price differences in exchange for the retention or sale of personal information.
            </p>
          </div>
        </section>

        {/* International Users */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">International Users</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              BridgeReport.org is operated by Moving Data Systems d.o.o., a company in Slovenia, which is the controller of the personal information described
              here. The Website is hosted by Vercel on servers in the United States, and Google and Microsoft process analytics data in the United States, so
              information about your visit is transferred there under the safeguards those companies provide.
            </p>
            <p>
              If you are in the European Economic Area, the United Kingdom or Switzerland, we process analytics data on the basis of our legitimate interest in
              running and improving the Website, and the information you send us by email to answer you. You may ask for access, correction, deletion or
              restriction of your information, object to its processing, and complain to your data protection authority (in Slovenia, the Information
              Commissioner).
            </p>
          </div>
        </section>

        {/* Children's Privacy */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Children&apos;s Privacy</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              Our Website is not intended for children under the age of 13 (or under the age of 16 for children in the European Economic Area). We do not knowingly collect personal information from children under these ages. If you are a parent or guardian and believe that your child has provided us with personal information, please contact us immediately at <a href="mailto:info@bridgereport.org" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">info@bridgereport.org</a>, and we will take steps to delete such information from our records.
            </p>
          </div>
        </section>

        {/* Changes to Privacy Policy */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Changes to This Privacy Policy</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make material changes to this Privacy Policy, we will:
            </p>
            <ul>
              <li>Post the updated Privacy Policy on this page</li>
              <li>Update the &quot;Last Updated&quot; date at the top of this Privacy Policy</li>
              <li>Take other steps as required by applicable law</li>
            </ul>
            <p>
              We encourage you to review this Privacy Policy periodically to stay informed about how we are protecting your information. Your continued use of the Website after any changes to this Privacy Policy constitutes your acceptance of the revised policy.
            </p>
          </div>
        </section>

        {/* Contact Information */}
        <section className="mb-10">
          <h2 className="m-0 mb-4 border-t-2 border-ink pt-8 font-cond text-[30px] font-bold leading-tight">Contact Us</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              If you have any questions, concerns, or requests regarding this Privacy Policy or our privacy practices, please contact us:
            </p>
          </div>
          <div className="mt-4 border-l-4 border-ink bg-[#f5f7f9] p-5">
            <p className="mb-2 text-ink-2">
              <strong>Email:</strong>{' '}
              <a href="mailto:info@bridgereport.org" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                info@bridgereport.org
              </a>
            </p>
            <p className="mb-2 text-ink-2">
              <strong>Controller:</strong> Moving Data Systems d.o.o., Smolnik 62, 2342 Ruse, Slovenia
            </p>
            <p className="text-ink-2">
              <strong>Website:</strong>{' '}
              <Link href="/contact" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                bridgereport.org/contact
              </Link>
            </p>
          </div>
          <div className="prose prose-lg max-w-none text-slate-700 mt-6">
            <p>
              When contacting us about a privacy concern, please include as much detail as possible so we can address your inquiry effectively. We will respond to your inquiry within a reasonable timeframe.
            </p>
          </div>
        </section>

        {/* Footer Navigation */}
        <section className="mt-12 border-t-2 border-ink pt-8">
          <div className="flex flex-wrap gap-4 justify-center text-[15px] text-ink-2">
            <Link href="/about" className="underline decoration-1 underline-offset-2 hover:text-pencil">About Us</Link>
            <span className="text-ink-2">|</span>
            <Link href="/contact" className="underline decoration-1 underline-offset-2 hover:text-pencil">Contact</Link>
            <span className="text-ink-2">|</span>
            <Link href="/terms" className="underline decoration-1 underline-offset-2 hover:text-pencil">Terms of Use</Link>
          </div>
        </section>
      </article>
      </main>
    </>
  );
}
