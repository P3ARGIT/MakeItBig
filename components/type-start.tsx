import { gather, growOnLoad } from '@/lib/type-motion';

/** Goes right after the element that holds the page title and starts its growth before the first paint. */
export default function TypeStart() {
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(${String(growOnLoad)})(document.currentScript.previousElementSibling.querySelector('.grow'),${String(gather)})` }} />;
}
