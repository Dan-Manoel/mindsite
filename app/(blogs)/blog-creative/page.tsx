import { permanentRedirect } from "next/navigation";

export default function BlogCreativeRedirectPage() {
  permanentRedirect("/blog");
}
