"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CommonLoadAnimation, {
  CommonLoadFade,
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";
import SmoothAnchorLink from "@/components/common/SmoothAnchorLink";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";
import type { BlogContentBlock, BlogPost } from "@/data/blogPosts";

interface BlogArticleViewProps {
  post: BlogPost;
  prevPost?: BlogPost | null;
  nextPost?: BlogPost | null;
}

function renderContentBlocks(blocks: BlogContentBlock[]) {
  // Group consecutive blocks by section/chapter so native .mxd-article__block spacing matches editorial layout
  const groups: Array<{ id?: string; kind?: string; items: BlogContentBlock[] }> = [];

  for (const block of blocks) {
    if (block.type === "quote") {
      groups.push({ kind: "block-quote", items: [block] });
    } else if (block.type === "image") {
      groups.push({ kind: "block-image", items: [block] });
    } else if (block.type === "heading" && block.level === 3) {
      groups.push({ id: block.id, items: [block] });
    } else {
      const current = groups[groups.length - 1];
      if (!current || current.kind) {
        groups.push({ items: [block] });
      } else {
        current.items.push(block);
      }
    }
  }

  return groups.map((group, groupIdx) => (
    <div
      key={group.id ?? `group-${groupIdx}`}
      id={group.id}
      className={`mxd-article__block${group.kind ? ` ${group.kind}` : ""}`}
    >
      {group.items.map((block, idx) => {
        const key = `${groupIdx}-${idx}`;
        switch (block.type) {
          case "excerpt":
            return (
              <p key={key} className="mxd-article__excerpt">
                {block.lead}
                {block.highlight ? (
                  <>
                    {" "}
                    <span>{block.highlight}</span>
                  </>
                ) : null}
              </p>
            );
          case "heading":
            return block.level === 3 ? (
              <h3 key={key}>{block.text}</h3>
            ) : (
              <h4 key={key}>{block.text}</h4>
            );
          case "paragraph":
            if (block.link) {
              return (
                <p key={key} className="mxd-article__normal">
                  {block.link.before}
                  <a
                    href={block.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {block.link.label}
                  </a>
                  {block.link.after}
                </p>
              );
            }
            return (
              <p key={key} className="mxd-article__normal">
                {block.leadStrong ? (
                  <>
                    <span>{block.leadStrong}</span>{" "}
                  </>
                ) : null}
                {block.text}
              </p>
            );
          case "quote":
            return (
              <blockquote key={key}>
                <p className="quote__text">
                  {block.lead}
                  {block.highlight ? (
                    <>
                      {" "}
                      <span>{block.highlight}</span>
                    </>
                  ) : null}
                </p>
                <p className="quote__cite">
                  <cite>{block.cite}</cite>
                </p>
              </blockquote>
            );
          case "list":
            if (block.ordered) {
              return (
                <ol key={key} className="article-ol">
                  {block.items.map((item, itemIdx) => (
                    <li key={itemIdx}>
                      {item.title && !item.text ? item.title : null}
                      {item.title && item.text ? (
                        <>
                          <span>{item.title}</span> {item.text}
                        </>
                      ) : null}
                      {!item.title && item.text ? item.text : null}
                      {item.subItems && item.subItems.length > 0 ? (
                        <ul className="article-ul">
                          {item.subItems.map((sub, subIdx) => (
                            <li key={subIdx}>{sub}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={key} className="article-ul">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>
                    {item.title ? (
                      <>
                        <span>{item.title}</span> {item.text}
                      </>
                    ) : (
                      item.text
                    )}
                  </li>
                ))}
              </ul>
            );
          case "image":
            return (
              <React.Fragment key={key}>
                {block.images.map((img, imgIdx) => (
                  <div key={imgIdx} className="block-image__container">
                    <Image
                      alt={img.alt}
                      src={img.src}
                      width={img.width}
                      height={img.height}
                    />
                    {img.tag ? (
                      <div className="block-image__tags">
                        <span className="tag tag-m tag-bg permanent">
                          {img.tag}
                        </span>
                      </div>
                    ) : null}
                  </div>
                ))}
              </React.Fragment>
            );
          default:
            return null;
        }
      })}
    </div>
  ));
}

export default function BlogArticleView({
  post,
  prevPost = null,
  nextPost = null,
}: BlogArticleViewProps) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const timeout = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 200);
    return () => clearTimeout(timeout);
  }, [post.slug]);

  const firstIntroEnd = post.content.findIndex(
    (b) => b.type === "heading" && b.level === 3,
  );
  const introBlocks =
    firstIntroEnd > 0 ? post.content.slice(0, firstIntroEnd) : post.content;
  const bodyBlocks =
    firstIntroEnd > 0 ? post.content.slice(firstIntroEnd) : [];

  return (
    <CommonLoadAnimation>
      <section className="mxd-section padding-bottom-default mxd-blog-article-section">
        <div className="mxd-container grid-l-container">
          {/* Block - Inner Headline Breadcrumbs Start */}
          <div className="mxd-block">
            <div className="inner-headline">
              <div className="container-fluid p-0">
                <div className="row g-0">
                  <div className="col-12 mxd-grid-item">
                    <CommonLoadFade index={0}>
                      <div className="inner-headline__breadcrumbs loading-fade">
                        <div className="breadcrumbs__nav">
                          <span>
                            <Link href="/">
                              <TextScramble className="mxd-scramble">
                                Início
                              </TextScramble>
                            </Link>
                          </span>
                          <span>
                            <Link href="/blog">
                              <TextScramble className="mxd-scramble">
                                Blog
                              </TextScramble>
                            </Link>
                          </span>
                          <span className="current-item">
                            {post.breadcrumbTitle ?? post.title}
                          </span>
                        </div>
                      </div>
                    </CommonLoadFade>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Block - Inner Headline Breadcrumbs End */}

          <div className="mxd-article-area">
            <div className="mxd-article-container mxd-grid-item">
              <article className="mxd-article loading-wrap">
                {/* Article Headline Start */}
                <div className="mxd-article__headline">
                  <CommonLoadItem index={0}>
                    <div className="mxd-article__tags loading-item">
                      {post.tags.map((tag, idx) => (
                        <Link key={tag} href="/blog">
                          <TextScramble
                            className={`tag tag-m meta-tag${idx < post.tags.length - 1 ? " comma-tag" : ""} mxd-scramble`}
                          >
                            {tag}
                          </TextScramble>
                        </Link>
                      ))}
                    </div>
                  </CommonLoadItem>
                  <div className="mxd-article__title">
                    <CommonAnimatedText
                      as="h1"
                      className="small loading-split"
                      animation="splitLinesLoad"
                    >
                      {post.title}
                    </CommonAnimatedText>
                  </div>
                  <CommonLoadItem index={1}>
                    <div className="mxd-article__meta loading-item">
                      <div className="mxd-article__data">
                        <span className="tag tag-m meta-tag slash-tag">
                          {post.publishedAt}
                        </span>
                        <span className="tag tag-m meta-tag">
                          {post.readTime} de leitura
                        </span>
                      </div>
                    </div>
                  </CommonLoadItem>
                </div>
                {/* Article Headline End */}

                {/* Article Thumb Start */}
                <CommonLoadItem index={2}>
                  <div className="mxd-article__thumb loading-item">
                    <Image
                      alt={post.title}
                      src={post.coverImage}
                      width={1920}
                      height={1200}
                      priority
                    />
                  </div>
                </CommonLoadItem>
                {/* Article Thumb End */}

                {/* Article Content Start */}
                <div className="mxd-article__content">
                  {renderContentBlocks(introBlocks)}

                  {post.toc && post.toc.length > 0 && (
                    <div className="mxd-article__block block-table-of-contents">
                      <p className="table-of-contents__title">/ Índice:</p>
                      <ul className="table-of-contents__nav">
                        {post.toc.map((item) => (
                          <li key={item.id}>
                            <SmoothAnchorLink targetId={item.id}>
                              {item.label}
                            </SmoothAnchorLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {renderContentBlocks(bodyBlocks)}
                </div>
                {/* Article Content End */}
              </article>

              {/* Article Author Start */}
              <div className="mxd-article-author">
                <div className="mxd-article-author__data">
                  <div className="mxd-article-author__avatar">
                    <Image
                      alt={post.author.name}
                      src={post.author.avatar}
                      width={300}
                      height={300}
                    />
                  </div>
                  <div className="mxd-article-author__info">
                    <h4 className="mxd-article-author__name">
                      <span>{post.author.name}</span>
                      <small className="mxd-article-author__position">
                        {post.author.role}
                      </small>
                    </h4>
                    <div className="mxd-article-author__socials">
                      {post.author.linkedin && (
                        <a
                          href={post.author.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tag tag-m tag-bg default"
                        >
                          <TextScramble className="mxd-scramble">
                            LinkedIn
                          </TextScramble>
                        </a>
                      )}
                      {post.author.website && (
                        <a
                          href={post.author.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tag tag-m tag-bg default"
                        >
                          <TextScramble className="mxd-scramble">
                            MindSite
                          </TextScramble>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                {post.author.bio && (
                  <div className="mxd-article-author__quote">
                    <p className="mxd-article__normal">{post.author.bio}</p>
                  </div>
                )}
              </div>
              {/* Article Author End */}

              {/* Article Navigation Start (real adjacent articles only) */}
              {(prevPost || nextPost) && (
                <div className="mxd-article-navigation">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12 col-md-6 mxd-article-navigation__navitem left">
                        {prevPost && (
                          <>
                            <Link
                              className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-left"
                              href={`/blog/${prevPost.slug}`}
                              aria-label="Artigo Anterior"
                            >
                              <i>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  version="1.1"
                                  viewBox="0 0 18 18"
                                >
                                  <path d="M7.2,18v-3.6h3.6v3.6h-3.6ZM3.6,7.2H0v3.6h3.6v3.6h3.6v-3.6h10.8v-3.6H7.2v-3.6h-3.6s0,3.6,0,3.6ZM7.2,3.6h3.6V0h-3.6v3.6Z" />
                                </svg>
                              </i>
                              <TextScramble className="btn-caption mxd-scramble">
                                Anterior
                              </TextScramble>
                            </Link>
                            <Link
                              className="mxd-article-navigation__link"
                              href={`/blog/${prevPost.slug}`}
                            >
                              <span>{prevPost.title}</span>
                            </Link>
                          </>
                        )}
                      </div>
                      <div className="col-12 col-md-6 mxd-article-navigation__navitem right">
                        {nextPost && (
                          <>
                            <Link
                              className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-right"
                              href={`/blog/${nextPost.slug}`}
                              aria-label="Próximo Artigo"
                            >
                              <TextScramble className="btn-caption mxd-scramble">
                                Próximo
                              </TextScramble>
                              <i>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  version="1.1"
                                  viewBox="0 0 18 18"
                                >
                                  <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                </svg>
                              </i>
                            </Link>
                            <Link
                              className="mxd-article-navigation__link"
                              href={`/blog/${nextPost.slug}`}
                            >
                              <span>{nextPost.title}</span>
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {/* Article Navigation End */}

              {/* Article Conversion CTA Start (replaces fake static comments form) */}
              <div className="mxd-article-cta">
                <span className="mxd-article-cta__eyebrow">
                  [ PRÓXIMO PASSO · MINDSITE ]
                </span>
                <h3 className="mxd-article-cta__title">
                  Gostou deste conteúdo? Vamos conversar sobre o seu projeto.
                </h3>
                <p className="mxd-article-cta__text">
                  Criamos sites de alta performance, lojas virtuais e sistemas
                  SaaS sob medida — da arquitetura inicial à sustentação em
                  produção.
                </p>
                <div className="mxd-hero-editorial-actions mxd-article-cta__actions">
                  <TrackedWhatsAppLink
                    location="blog_article_cta"
                    message={`Olá! Acabei de ler o artigo "${post.title}" no blog da MindSite e gostaria de conversar sobre o meu projeto.`}
                    className="mxd-hero-editorial-link mxd-hero-editorial-link--primary"
                  >
                    <span className="mxd-hero-editorial-dot" aria-hidden="true" />
                    <TextScramble className="mxd-scramble">
                      Falar no WhatsApp
                    </TextScramble>
                    <span className="mxd-hero-editorial-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </TrackedWhatsAppLink>
                  <span
                    className="mxd-hero-editorial-divider"
                    aria-hidden="true"
                  />
                  <Link
                    href="/#demo"
                    className="mxd-hero-editorial-link mxd-hero-editorial-link--secondary"
                  >
                    <TextScramble className="mxd-scramble">
                      Explorar Modelos ao Vivo
                    </TextScramble>
                    <span className="mxd-hero-editorial-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
              {/* Article Conversion CTA End */}
            </div>
          </div>
        </div>
      </section>
    </CommonLoadAnimation>
  );
}
