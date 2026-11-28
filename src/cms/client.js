import {createClient} from '@sanity/client'

const contentUrl = import.meta.env.VITE_CMS_CONTENT_URL?.trim() || "";
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID?.trim() || "";
const dataset = import.meta.env.VITE_SANITY_DATASET?.trim() || "";
const apiVersion = import.meta.env.VITE_SANITY_API_VERSION?.trim() || "2026-11-28";

export const sanityEnabled = Boolean(projectId && dataset);
export const cmsEnabled = Boolean(contentUrl || sanityEnabled);

const sanityClient = sanityEnabled
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: true,
      perspective: 'published',
    })
  : null;

async function request(method, bodyContent, token) {
  if (!cmsEnabled) return null;

  const headers = { Accept: "application/json" };
  const options = { method, headers, cache: "no-store" };
  if (bodyContent !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify({ content: bodyContent });
  }
  if (token && new URL(contentUrl, window.location.href).origin === window.location.origin) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(contentUrl, options);
  if (!response.ok) {
    throw new Error(`CMS request failed (${response.status} ${response.statusText}).`);
  }

  if (response.status === 204) return null;
  const payload = await response.json();
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("CMS response must be a JSON object.");
  }
  const content = payload.content ?? null;
  if (content !== null && (typeof content !== "object" || Array.isArray(content))) {
    throw new Error("CMS response 'content' must be a JSON object or null.");
  }
  return content;
}

async function loadSanityContent() {
  if (!sanityClient) return null;

  const [settings, projects] = await Promise.all([
    sanityClient.fetch(`*[_type == "portfolio" && _id == "portfolio"][0]{
      brand,
      brandFont,
      brandSize,
      brandSpacing,
      brandWeight,
      brandItalic,
      brandUpper,
      brandX,
      brandY,
      name,
      role,
      tip,
      "logo": coalesce(logo.asset->url, ""),
      "image": coalesce(image.asset->url, ""),
      "model": coalesce(model.asset->url, ""),
      modelExt,
      modelName,
      modelRev,
      modelLabel,
      imageRev,
      imageFit,
      imagePop,
      imageBg,
      imageZoom,
      imageX,
      imageY,
      imageShape,
      modelShape,
      archX,
      archY,
      archW,
      archH,
      modelX,
      modelY,
      modelS,
      nameX,
      nameY,
      descX,
      descY,
      expX,
      expY,
      theme,
      customColor,
      spotify,
      spotifyTitle,
      spotifyProfile,
      musicSplash,
      "spotifyList": spotifyList[]{ "id": _key, title, url },
      "infoItems": infoItems[]{ "id": _key, label, value, show },
      "socials": socials[]{ "id": _key, platform, value, show },
      showInfo,
      infoToggle,
      infoOpen,
      showSocials,
      combinedLabel,
      commOpen,
      collabOpen,
      chatEmail,
      chatGreeting,
      chatTypes,
      "chatLinks": chatLinks[]{ "id": _key, label, url },
      ctaTitle,
      ctaText,
      ctaButton,
      boardTitle,
      boardHint,
      boardBg,
      boardOpacity,
      boardDim,
      boardW,
      boardH,
      "boardItems": boardItems[]{
        "id": _key,
        type,
        "src": coalesce(image.asset->url, videoUrl, ""),
        text,
        font,
        size,
        weight,
        italic,
        color,
        align,
        x,
        y,
        w,
        op,
        rot,
        z
      },
      "featuredGalleries": featuredGalleries[]{
        "id": _key,
        title,
        width,
        height,
        x,
        y,
        "items": items[]{
          "id": _key,
          title,
          caption,
          mediaType,
          "src": coalesce(image.asset->url, file.asset->url, videoUrl, ""),
          "fileName": coalesce(file.asset->originalFilename, image.asset->originalFilename, fileName, "")
        }
      },
      aboutTitle,
      aboutBio,
      aboutLayout,
      personalInfo,
      "education": education[]{ "id": _key, degree, school, years, detail },
      "achievements": achievements[]{ "id": _key, title, issuer, year, detail },
      resumeDraft,
      cvUrl,
      "cvFile": cvFile.asset->{
        "src": url,
        "fileName": originalFilename
      },
      skillsLayout,
      "skills": skills[]{ "id": _key, name, category, symbol, style },
      projectsLayout,
      "fonts": fonts[]{
        "id": _key,
        name,
        kind,
        "data": fontFile.asset->url
      },
      customCss,
      "lines": lines[]{ "id": _key, text },
      "ticker": ticker[]{ "id": _key, text }
    }`),
    sanityClient.fetch(`*[_type == "project"]|order(title asc){
      "id": _id,
      legacyId,
      title,
      overview,
      description,
      process,
      finalOutput,
      "mockups": mockups[]{
        "id": _key,
        title,
        caption,
        "src": image.asset->url,
        "mediaType": "image",
        "fileName": image.asset->originalFilename
      },
      "photos": photos[]{
        "id": _key,
        title,
        caption,
        "src": image.asset->url,
        "mediaType": "image",
        "fileName": image.asset->originalFilename
      }
    }`),
  ]);

  return {
    ...(settings || {}),
    projects: Array.isArray(projects) ? projects : [],
  };
}

export async function loadCmsContent() {
  if (sanityClient) return loadSanityContent();
  if (contentUrl) return request("GET");
  return null;
}

export function publishCmsContent(content, token) {
  if (sanityClient) {
    return Promise.reject(new Error("Sanity content is edited and published in Sanity Studio."));
  }
  if (contentUrl) return request("PUT", content, token);
  return Promise.resolve(null);
}
