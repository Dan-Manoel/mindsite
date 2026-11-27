import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  blogPosts,
  getAdjacentBlogPosts,
  getBlogPostBySlug,
  getRelatedBlogPosts,
} from "@/data/blogPosts";
import BlogArticleView from "@/components/blogs/BlogArticleView";
import MoreOnTopic from "@/components/blogs/blog-article/MoreOnTopic";
import CTAWithMarquee from "@/components/blogs/blog-article/CTAWithMarquee";

interface BlogSlugPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return blogPosts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: BlogSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Artigo não encontrado | Blog MindSite",
    };
  }

  const canonicalUrl = `https://www.mindsite.com.br/blog/${post.slug}`;

  return {
    title: `${post.title} | Blog MindSite`,
    description: post.excerpt,
    authors: [{ name: post.author.name }],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: canonicalUrl,
      type: "article",
      publishedTime: post.publishedIso,
      authors: [post.author.name],
      tags: post.tags,
      images: [
        {
          url: `https://www.mindsite.com.br${post.coverImage}`,
          alt: post.title,
        },
      ],
    },
  };
}

export default async function BlogSlugPage({ params }: BlogSlugPageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = getRelatedBlogPosts(post.slug, 3);
  const { prev, next } = getAdjacentBlogPosts(post.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: `https://www.mindsite.com.br${post.coverImage}`,
    datePublished: post.publishedIso,
    dateModified: post.publishedIso,
    author: {
      "@type": "Person",
      name: post.author.name,
      jobTitle: post.author.role,
      url: post.author.linkedin ?? "https://www.mindsite.com.br",
    },
    publisher: {
      "@type": "Organization",
      name: "MindSite",
      url: "https://www.mindsite.com.br",
      logo: {
        "@type": "ImageObject",
        url: "https://www.mindsite.com.br/img/logo-email.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.mindsite.com.br/blog/${post.slug}`,
    },
    keywords: post.tags.join(", "),
  };

  return (
    <div className="mxd-page-content inner-page-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogArticleView post={post} prevPost={prev} nextPost={next} />
      <MoreOnTopic posts={relatedPosts} />
      <CTAWithMarquee />
    </div>
  );
}
