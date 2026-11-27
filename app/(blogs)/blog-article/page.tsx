import { permanentRedirect } from "next/navigation";
import { PRIMARY_BLOG_SLUG } from "@/data/blogPosts";

export default function BlogArticleRedirectPage() {
  permanentRedirect(`/blog/${PRIMARY_BLOG_SLUG}`);
}
