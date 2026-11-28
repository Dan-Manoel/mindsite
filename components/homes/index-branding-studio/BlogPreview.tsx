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
  const featuredPosts = blogPosts.slice(0, 3);

  return (
    <>
      <PinnedSection
        blurSection
        className="mxd-section padding-top-title padding-bottom-preview"
      >
        <PinnedSection.Inner>
          {/* Block - Section Title v04 Start */}
          <div className="mxd-block">
            <div className="mxd-section-title pre-subtitle-s controls-bottom-mobile">
              <div className="container-fluid p-0">
                <div className="row g-0">
                  <div className="col-12 col-xl-6 mxd-grid-item-s">
                    <div className="mxd-section-title__title pre-caption">
                      <CommonAnimatedText
                        as="h2"
                        className="mxd-split-lines"
                        animation="splitLines"
                      >
                        Últimos
                        <br />
                        artigos
                      </CommonAnimatedText>
                    </div>
                  </div>
                  <div className="col-12 col-xl-5 mxd-grid-item-s">
                    <div className="mxd-section-title__data top-controls">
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
                            Ver Artigos
                          </TextScramble>
                        </Link>
                      </CommonScrollAnimated>
                      <div className="mxd-section-title__caption pre-controls">
                        <CommonAnimatedText
                          as="p"
                          className="t-bold t-large mxd-split-lines"
                          animation="splitLines"
                        >
                          Reflexões sobre posicionamento, sistemas de marca e
                          decisões de tecnologia.
                          <span>
                            Conteúdo prático para orientar sua presença digital.
                          </span>
                        </CommonAnimatedText>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Block - Section Title v04 End */}
          {/* Block - Blog Preview Grid Start */}
          <div className="mxd-block">
            <div className="mxd-blog-grid">
              <div className="container-fluid p-0">
                <div className="row g-0 mxd-blog-grid__gallery">
                  {featuredPosts.map((post) => (
                    <CommonCardBatchAnimated
                      key={post.slug}
                      className="col-12 col-lg-4 mxd-blog-item mxd-blog-item-s animate-card-3"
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
                            className="blog-name-s"
                            href={`/blog/${post.slug}`}
                          >
                            {post.title}
                          </Link>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Block - Blog Preview Grid End */}
          <PinnedSection.Trigger />
        </PinnedSection.Inner>
      </PinnedSection>
    </>
  );
}
