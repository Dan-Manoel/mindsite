"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import BlurSection from "@/components/animations/BlurSection";
import CommonLoadAnimation, {
  CommonLoadFade,
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";
import {
  getBlogCategories,
  getFeaturedBlogPost,
  type BlogPost,
} from "@/data/blogPosts";

const POSTS_PER_PAGE = 6;

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function padTwo(n: number): string {
  return String(n).padStart(2, "0");
}

interface BlogIndexViewProps {
  posts: BlogPost[];
}

export default function BlogIndexView({ posts }: BlogIndexViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const categories = useMemo(() => getBlogCategories(posts), [posts]);

  const allTags = useMemo(() => {
    const seen = new Set<string>();
    for (const post of posts) {
      for (const tag of post.tags) {
        seen.add(tag);
      }
    }
    return Array.from(seen);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const normalizedQuery = normalizeSearch(searchQuery);
    return posts.filter((post) => {
      if (activeCategory && post.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = normalizeSearch(
        `${post.title} ${post.excerpt} ${post.category} ${post.tags.join(" ")}`,
      );
      return haystack.includes(normalizedQuery);
    });
  }, [posts, activeCategory, searchQuery]);

  const isFiltered = Boolean(activeCategory || searchQuery.trim());

  const featuredPost = useMemo(() => {
    if (filteredPosts.length === 0) return undefined;
    if (!isFiltered && currentPage === 1) {
      return getFeaturedBlogPost(filteredPosts);
    }
    if (filteredPosts.length === 1) {
      return filteredPosts[0];
    }
    return undefined;
  }, [filteredPosts, isFiltered, currentPage]);

  const listPosts = useMemo(() => {
    if (!featuredPost) return filteredPosts;
    return filteredPosts.filter((post) => post.slug !== featuredPost.slug);
  }, [filteredPosts, featuredPost]);

  const shouldPaginate = posts.length > POSTS_PER_PAGE && listPosts.length > POSTS_PER_PAGE;
  const totalPages = shouldPaginate
    ? Math.ceil(listPosts.length / POSTS_PER_PAGE)
    : 1;
  const safePage = Math.min(currentPage, totalPages);

  const visibleListPosts = useMemo(() => {
    if (!shouldPaginate) return listPosts;
    const start = (safePage - 1) * POSTS_PER_PAGE;
    return listPosts.slice(start, start + POSTS_PER_PAGE);
  }, [listPosts, shouldPaginate, safePage]);

  const recentPosts = useMemo(() => posts.slice(0, 3), [posts]);

  const handleCategoryChange = (category: string | null) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  const handleTagClick = (tag: string) => {
    setActiveCategory(null);
    setSearchQuery((prev) => (normalizeSearch(prev) === normalizeSearch(tag) ? "" : tag));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setActiveCategory(null);
    setCurrentPage(1);
  };

  return (
    <CommonLoadAnimation>
      <>
        {/* Header Section Start */}
        <BlurSection className="mxd-section">
          <div className="mxd-container grid-l-container">
            <div className="mxd-block loading-wrap">
              <div className="inner-headline margin-bottom-subtitle">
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
                            <span className="current-item">Blog</span>
                          </div>
                        </div>
                      </CommonLoadFade>
                    </div>
                    <div className="col-12">
                      <div className="inner-headline__content has-large-title">
                        <div className="container-fluid p-0">
                          <div className="row g-0">
                            <div className="col-12 col-xl-8 mxd-grid-item">
                              <CommonLoadItem index={0}>
                                <div className="inner-headline__title pre-subtitle-large loading-item">
                                  <h1 className="large">
                                    Blog<sup>({padTwo(posts.length)})</sup>
                                  </h1>
                                </div>
                              </CommonLoadItem>
                              <CommonLoadItem index={1}>
                                <div className="inner-headline__subtitle loading-item">
                                  <p>
                                    Insights práticos sobre desenvolvimento web,
                                    performance, e-commerce, sistemas SaaS e{" "}
                                    <span>
                                      estratégias digitais para fazer seu
                                      negócio crescer.
                                    </span>
                                  </p>
                                </div>
                              </CommonLoadItem>
                            </div>
                            <div className="col-12 col-xl-4 mxd-grid-item">
                              <div className="inner-headline__tags align-end-desktop tags-large-subtitle">
                                {allTags.map((tag, idx) => {
                                  const isTagActive =
                                    normalizeSearch(searchQuery) ===
                                    normalizeSearch(tag);
                                  return (
                                    <CommonLoadItem key={tag} index={idx + 2}>
                                      <button
                                        type="button"
                                        onClick={() => handleTagClick(tag)}
                                        className={`loading-item mxd-blog-tag-filter${isTagActive ? " is-active" : ""}`}
                                      >
                                        <TextScramble className="tag tag-m meta-tag mxd-scramble">
                                          {tag}
                                        </TextScramble>
                                      </button>
                                    </CommonLoadItem>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </BlurSection>
        {/* Header Section End */}

        {/* Blog Content & Sidebar Section Start */}
        <section className="mxd-section padding-bottom-default mxd-blog-index-section">
          <div className="mxd-container grid-l-container">
            <CommonLoadFade index={1}>
              <div className="mxd-posts-area loading-fade">
                {/* Posts Container Start */}
                <div className="mxd-posts-container mxd-grid-item">
                  {isFiltered && (
                    <div className="mxd-blog-filter-bar">
                      <span className="mxd-blog-filter-bar__label">
                        {filteredPosts.length}{" "}
                        {filteredPosts.length === 1
                          ? "artigo encontrado"
                          : "artigos encontrados"}
                        {activeCategory ? ` em "${activeCategory}"` : ""}
                        {searchQuery.trim()
                          ? ` para "${searchQuery.trim()}"`
                          : ""}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="mxd-blog-filter-bar__reset"
                      >
                        Limpar filtros ✕
                      </button>
                    </div>
                  )}

                  {filteredPosts.length === 0 ? (
                    <div className="mxd-blog-empty">
                      <h3>Nenhum artigo encontrado</h3>
                      <p>
                        Não encontramos publicações que correspondam à sua busca
                        atual. Tente outro termo ou limpe os filtros para ver
                        todos os artigos.
                      </p>
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="btn btn-line btn-line-default"
                      >
                        <span className="btn-caption">Ver todos os artigos</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Featured Post Start */}
                      {featuredPost && (
                        <article className="mxd-post post-featured">
                          <Link
                            className="post-featured__container active-cursor-permanent"
                            data-cursor-text="Ler Post"
                            href={`/blog/${featuredPost.slug}`}
                          >
                            <div className="post-featured__thumb">
                              <Image
                                alt={featuredPost.title}
                                src={
                                  featuredPost.featuredImage ??
                                  featuredPost.coverImage
                                }
                                width={1400}
                                height={900}
                              />
                              <div className="post-featured__cover" />
                            </div>
                            <div className="post-featured__content">
                              <div className="post-featured__meta">
                                <div className="post-featured__data">
                                  <TextScramble className="tag tag-s-mobile tag-permanent mxd-scramble">
                                    {featuredPost.publishedAt}
                                  </TextScramble>
                                  <TextScramble className="tag tag-s-mobile tag-permanent mxd-scramble">
                                    {`${featuredPost.readTime} de leitura`}
                                  </TextScramble>
                                </div>
                                <div className="post-featured__categories">
                                  {featuredPost.tags.map((tag) => (
                                    <TextScramble
                                      key={tag}
                                      className="tag tag-s-mobile tag-permanent mxd-scramble"
                                    >
                                      {tag}
                                    </TextScramble>
                                  ))}
                                </div>
                              </div>
                              <div className="post-featured__info">
                                <h2 className="post-featured__title permanent">
                                  {featuredPost.title}
                                </h2>
                                <div className="post-featured__excerpt">
                                  <p className="t-medium t-permanent">
                                    {featuredPost.excerpt}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </article>
                      )}
                      {/* Featured Post End */}

                      {/* Regular Posts Group Start */}
                      {visibleListPosts.length > 0 && (
                        <div className="mxd-posts-list">
                          {visibleListPosts.map((post) => (
                            <article
                              key={post.slug}
                              className="mxd-post post-simple"
                            >
                              <div className="post-simple__divider top" />
                              <Link
                                className="post-simple__container active-cursor-image active-cursor-permanent"
                                data-cursor-image={
                                  post.previewImage ?? post.coverImage
                                }
                                data-cursor-text="Ler Post"
                                href={`/blog/${post.slug}`}
                              >
                                <div className="container-fluid px-0 post-simple__inner">
                                  <div className="row gx-0">
                                    <div className="col-12">
                                      <div className="post-simple__meta">
                                        <span className="meta-tag comma-tag">
                                          {post.category}
                                        </span>
                                        {post.tags.slice(0, 2).map((tag) => (
                                          <span
                                            key={tag}
                                            className="meta-tag comma-tag"
                                          >
                                            {tag}
                                          </span>
                                        ))}
                                        <span className="meta-time">
                                          {post.readTime}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="col-12 col-xxl-7">
                                      <div className="post-simple__title">
                                        <h3>{post.title}</h3>
                                        <div className="post-simple__data">
                                          <span className="meta-author comma-tag">
                                            {post.author.name}
                                          </span>
                                          <span className="meta-date">
                                            {post.publishedAt}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="col-12 col-xxl-5">
                                      <div className="post-simple__excerpt">
                                        <p className="t-medium">
                                          {post.excerpt}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </Link>
                              <div className="post-simple__divider bottom" />
                            </article>
                          ))}
                        </div>
                      )}
                      {/* Regular Posts Group End */}

                      {/* Blog Pagination (only when > 6 articles) Start */}
                      {shouldPaginate && totalPages > 1 && (
                        <div className="mxd-blog-pagination">
                          <div className="mxd-blog-pagination__inner">
                            <nav
                              className="mxd-blog-pagination__items"
                              aria-label="Paginação do blog"
                            >
                              <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() =>
                                  setCurrentPage((p) => Math.max(1, p - 1))
                                }
                                className="mxd-blog-pagination__item blog-pagination-control prev btn btn-line-icon btn-line-default slide-left"
                                aria-label="Página Anterior"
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
                              </button>
                              {Array.from(
                                { length: totalPages },
                                (_, i) => i + 1,
                              ).map((pageNum) => (
                                <button
                                  key={pageNum}
                                  type="button"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={`mxd-blog-pagination__item blog-pagination-number btn mxd-scramble${safePage === pageNum ? " active" : ""}`}
                                >
                                  <span className="btn-caption">
                                    {padTwo(pageNum)}
                                  </span>
                                </button>
                              ))}
                              <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() =>
                                  setCurrentPage((p) =>
                                    Math.min(totalPages, p + 1),
                                  )
                                }
                                className="mxd-blog-pagination__item blog-pagination-control next btn btn-line-icon btn-line-default slide-right"
                                aria-label="Próxima Página"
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
                              </button>
                            </nav>
                          </div>
                        </div>
                      )}
                      {/* Blog Pagination End */}
                    </>
                  )}
                </div>
                {/* Posts Container End */}

                {/* Sidebar Start */}
                <aside className="mxd-sidebar mxd-grid-item">
                  {/* Search widget */}
                  <div className="mxd-sidebar__widget widget-search">
                    <div className="widget-search__form">
                      <form
                        className="form search-form"
                        onSubmit={(e) => e.preventDefault()}
                      >
                        <input
                          id="search"
                          type="search"
                          name="search"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                          }}
                          placeholder="Pesquisar"
                          aria-label="Pesquisar artigos no blog"
                        />
                        <button
                          className="btn btn-form no-scale btn-absolute-right btn-line-medium"
                          type={searchQuery ? "button" : "submit"}
                          onClick={
                            searchQuery
                              ? () => {
                                  setSearchQuery("");
                                  setCurrentPage(1);
                                }
                              : undefined
                          }
                          aria-label={
                            searchQuery ? "Limpar pesquisa" : "Pesquisar"
                          }
                        >
                          <i
                            className={
                              searchQuery
                                ? "ph ph-x"
                                : "ph ph-magnifying-glass"
                            }
                          />
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Categories widget */}
                  <div className="mxd-sidebar__widget">
                    <div className="widget__title">
                      <p>/ Descobrir</p>
                    </div>
                    <ul className="widget__categories">
                      <li className="categories__item">
                        <button
                          type="button"
                          onClick={() => handleCategoryChange(null)}
                          className={`categories__link mxd-blog-cat-btn${activeCategory === null ? " is-active" : ""}`}
                        >
                          Todos
                          <span>{padTwo(posts.length)}</span>
                        </button>
                      </li>
                      {categories.map((cat) => (
                        <li key={cat.name} className="categories__item">
                          <button
                            type="button"
                            onClick={() => handleCategoryChange(cat.name)}
                            className={`categories__link mxd-blog-cat-btn${activeCategory === cat.name ? " is-active" : ""}`}
                          >
                            {cat.name}
                            <span>{padTwo(cat.count)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Recent posts widget */}
                  {recentPosts.length > 0 && (
                    <div className="mxd-sidebar__widget">
                      <div className="widget__title">
                        <p>/ Últimas publicações</p>
                      </div>
                      <ul className="widget__recent-posts">
                        {recentPosts.map((post) => (
                          <li key={post.slug} className="recent-post__item">
                            <div className="recent-post__thumb">
                              <Link href={`/blog/${post.slug}`}>
                                <Image
                                  alt={post.title}
                                  src={post.previewImage ?? post.coverImage}
                                  width={300}
                                  height={300}
                                />
                              </Link>
                            </div>
                            <div className="recent-post__content">
                              <div className="recent-post__meta">
                                {post.tags.slice(0, 2).map((tag, idx) => (
                                  <span
                                    key={tag}
                                    className={`meta-tag tag-s${idx === 0 && post.tags.length > 1 ? " comma-tag" : ""}`}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="recent-post__title">
                                <Link href={`/blog/${post.slug}`}>
                                  {post.title}
                                </Link>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* MindSite Commercial CTA Widget */}
                  <div className="mxd-sidebar__widget bg-base-tint radius-m mxd-blog-sidebar-cta">
                    <div className="widget__title">
                      <p>/ MindSite</p>
                    </div>
                    <div className="mxd-blog-sidebar-cta__body">
                      <h3 className="mxd-blog-sidebar-cta__heading">
                        Precisa de um site, loja virtual ou sistema sob medida?
                      </h3>
                      <p className="mxd-blog-sidebar-cta__text">
                        Converse diretamente com nossa equipe técnica e receba
                        um diagnóstico claro para tirar seu projeto do papel.
                      </p>
                      <TrackedWhatsAppLink
                        location="blog_sidebar"
                        message="Olá! Estava lendo o blog da MindSite e gostaria de conversar sobre um site, loja virtual ou sistema sob medida."
                        className="mxd-blog-sidebar-cta__btn"
                      >
                        <span>Falar no WhatsApp</span>
                        <span aria-hidden="true">↗</span>
                      </TrackedWhatsAppLink>
                    </div>
                  </div>
                </aside>
                {/* Sidebar End */}
              </div>
            </CommonLoadFade>
          </div>
        </section>
        {/* Blog Content & Sidebar Section End */}
      </>
    </CommonLoadAnimation>
  );
}
