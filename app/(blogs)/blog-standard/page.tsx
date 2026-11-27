import { permanentRedirect } from "next/navigation";

export default function BlogStandardRedirectPage() {
  permanentRedirect("/blog");
}
