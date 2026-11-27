import type { Metadata } from "next";
import { blogPosts } from "@/data/blogPosts";
import BlogIndexView from "@/components/blogs/BlogIndexView";
import CTAWithMarquee from "@/components/blogs/blog-standard/CTAWithMarquee";

export const metadata: Metadata = {
  title: "Blog | MindSite — Sites, E-commerce, SaaS e Estratégia Digital",
  description:
    "Insights práticos sobre desenvolvimento web, performance, e-commerce, sistemas SaaS e estratégias digitais para fazer seu negócio crescer.",
  openGraph: {
    title: "Blog | MindSite — Sites, E-commerce, SaaS e Estratégia Digital",
    description:
      "Insights práticos sobre desenvolvimento web, performance, e-commerce, sistemas SaaS e estratégias digitais para fazer seu negócio crescer.",
    url: "https://www.mindsite.com.br/blog",
    type: "website",
  },
};

export default function BlogPage() {
  return (
    <div className="mxd-page-content inner-page-content">
      <BlogIndexView posts={blogPosts} />
      <CTAWithMarquee />
    </div>
  );
}
