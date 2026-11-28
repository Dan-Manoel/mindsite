"use client";

import PinnedSection from "@/components/animations/PinnedSection";
import Link from "next/link";
import Image from "next/image";
import {
  CommonScrollAnimated,
  CommonCardBatchAnimated,
} from "@/components/animations/CommonScrollAnimated";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";
import { blogPosts } from "@/data/blogPosts";

export default function BlogPreview() {
  const featuredPosts = blogPosts.slice(0, 3);

  return (
    <>
      <PinnedSection
        blurSection
        className="mxd-section padding-top-subtitle-mobile padding-bottom-preview"
      >
        <PinnedSection.Inner>
          <div className="mxd-container grid-l-container">
            {/* Block - Section Title v05 Start */}
            <div className="mxd-block">
              <div className="mxd-section-title pre-subtitle-s">
                <div className="container-fluid p-0">
                  <div className="row g-0 d-flex flex-column-reverse flex-xl-row">
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-title__title">
                        <CommonAnimatedText
                          as="h2"
                          className="reveal-type"
                          animation="revealType"
                        >
                          Nossos artigos
                          <br />
                          mais recentes
                        </CommonAnimatedText>
                      </div>
                    </div>
                    <div className="col-12 col-xl-4 mxd-grid-item">
                      <div className="mxd-section-title__data top-controls">
                        <CommonScrollAnimated
                          className="mxd-section-title__controls pre-title justify-end anim-uni-in-up"
                          as="div"
                          animation="inUp"
                        >
                          <Link
                            className="btn btn-line btn-line-default"
                            href="/blog"
                          >
                            <TextScramble className="btn-caption mxd-scramble">
                              Nosso Blog
                            </TextScramble>
                          </Link>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Section Title v05 End */}
            {/* Block - Blog Preview Grid x3 Start */}
            <div className="mxd-block">
              <div className="mxd-blog-grid">
                <div className="container-fluid p-0">
                  <div className="row g-0 mxd-blog-grid__gallery">
                    {featuredPosts.map((post) => (
                      <CommonCardBatchAnimated
                        key={post.slug}
                        className="col-12 col-lg-4 mxd-blog-item animate-card-3"
                        as="div"
                        columns={3}
                      >
                        <div className="mxd-blog-item__date">
                          <span className="meta-date">{post.publishedAt}</span>
                        </div>
                        <Link
                          className="mxd-blog-item__media active-cursor-permanent"
                          data-cursor-text="Ler Artigo"
                          href={`/blog/${post.slug}`}
                        >
                          <Image
                            className=""
                            alt={post.title}
                            src={post.previewImage ?? post.coverImage}
                            width={1200}
                            height={800}
                          />
                        </Link>
                        <div className="mxd-blog-item__caption">
                          <div className="mxd-blog-item__title">
                            <Link
                              className="blog-name-m"
                              href={`/blog/${post.slug}`}
                            >
                              {post.title}
                            </Link>
                          </div>
                          <div className="mxd-blog-item__tags">
                            {post.tags.slice(0, 3).map((tag) => (
                              <TextScramble
                                key={tag}
                                className="tag tag-s tag-medium mxd-scramble"
                              >
                                {tag}
                              </TextScramble>
                            ))}
                          </div>
                        </div>
                      </CommonCardBatchAnimated>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Blog Preview Grid x3 End */}
          </div>
          <PinnedSection.Trigger />
        </PinnedSection.Inner>
      </PinnedSection>
    </>
  );
}
