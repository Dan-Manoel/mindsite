"use client";

import PinnedSection from "@/components/animations/PinnedSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import Link from "next/link";
import Image from "next/image";
import {
  CommonScrollAnimated,
  CommonCardBatchAnimated,
} from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import { blogPosts } from "@/data/blogPosts";

export default function BlogPreview() {
  const posts = blogPosts.slice(0, 3);
  if (posts.length === 0) return null;

  return (
    <>
      <PinnedSection
        blurSection
        className="mxd-section padding-top-title padding-bottom-preview"
      >
        <PinnedSection.Inner>
          <div className="mxd-container grid-l-container">
            {/* Block - Section Title v04 Start */}
            <div className="mxd-block">
              <div className="mxd-section-title pre-subtitle-s">
                <div className="container-fluid p-0">
                  <div className="row g-0 d-flex flex-column-reverse flex-xl-row">
                    <div className="col-12 col-xl-4 mxd-grid-item">
                      <div className="mxd-section-title__data top-caption">
                        <div className="mxd-section-title__caption pre-controls">
                          <CommonAnimatedText
                            as="p"
                            className="t-bold t-large mxd-split-lines"
                            animation="splitLines"
                          >
                            Anotações práticas sobre design web, performance e{" "}
                            <span>estratégias digitais que geram resultado.</span>
                          </CommonAnimatedText>
                        </div>
                        <CommonScrollAnimated
                          className="mxd-section-title__controls anim-uni-in-up"
                          as="div"
                          animation="inUp"
                        >
                          <Link
                            className="btn btn-line btn-line-default"
                            href="/blog"
                          >
                            <TextScramble className="btn-caption mxd-scramble">
                              Ver Todos os Artigos
                            </TextScramble>
                          </Link>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-title__title pre-caption">
                        <CommonAnimatedText
                          as="h2"
                          className="mxd-split-lines"
                          animation="splitLines"
                        >
                          Meus insights
                          <br />
                          mais recentes
                        </CommonAnimatedText>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Section Title v04 End */}
            {/* Block - Blog Preview Grid x3 Start */}
            <div className="mxd-block">
              <div className="mxd-blog-grid">
                <div className="container-fluid p-0">
                  <div className="row g-0 mxd-blog-grid__gallery">
                    {posts.map((post) => (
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
                            alt={post.title}
                            src={post.featuredImage ?? post.coverImage}
                            width={1170}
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
                            {post.tags.map((tag) => (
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
