"use client";
import { useCallback, useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";
import { getSafeExternalEmbedUrl } from "@/lib/safe-external-embed";
import { getSafeExternalPageUrl } from "@/lib/safe-external-page-url";
import { isSafePublicHttpsEvidenceUrl } from "@/lib/safe-rights-evidence-url";
import { getSafeAudioUrl, getSafeVideoUrl } from "@/lib/safe-media-url";
import { hasLatinSpanishAudio, hasRequiredLanguageCoverage } from "@/lib/catalog-language-coverage";
import { getAdminLanguageReviewBadge } from "@/lib/admin-language-review-badge";
import { isLatinSpanishLanguage } from "@/lib/safe-media-url";
import { normalizeSafeSubtitleTracks } from "@/lib/safe-subtitle-track";
import { canMarkAdminContentPremium } from "@/lib/admin-premium-eligibility";
import { buildCatalogMediaObjectPath, NOIR_MEDIA_BUCKET, uploadCatalogMediaResumable, validateCatalogMediaFile } from "@/lib/catalog-media-storage";
import { parseNoirStorageReference } from "@/lib/supabase/noir-media-signing";
type Movie={id:string;title:string;synopsis:string|null;genre:string|null;release_year:number|null;status:string;published:boolean;content_type:string;requires_premium:boolean;has_latin_spanish:boolean;content_metadata:Record<string,unknown>|null;video_url:string|null;fallback_video_url:string|null;audio_url:string|null;audio_tracks:unknown};
type LibriVoxPreviewBook={id:string;title:string;audio_tracks:unknown};
function getLibriVoxPreviewTracks(value:unknown):Array<{label:string;url:string}>{
 if(!Array.isArray(value))return [];
 return value.flatMap((track,index)=>{
  if(!track||typeof track!=="object"||Array.isArray(track))return [];
  const item=track as Record<string,unknown>;
  const url=getSafeAudioUrl(item.url);
  if(!url)return [];
  const host=new URL(url).hostname.toLowerCase();
  if(host!=="archive.org"&&!host.endsWith(".archive.org"))return [];
  const label=typeof item.label==="string"&&item.label.trim()?item.label.trim():"Pista "+(index+1);
  return [{label,url}];
 });
}
function canMarkPremium(movie:Movie):boolean{
 return canMarkAdminContentPremium(movie);
}
type ArchiveBackfillStatus={nextOffset:number;completed:boolean;totalImported:number;updatedAt:string|null;lockActive:boolean};
const PAGE_SIZE=50;
const empty={title:"",content_type:"movie",synopsis:"",genre:"Drama",release_year:"2026",duration:"",art:"bunny",video_url:"",audio_url:"",reader_url:"",external_embed_url:"",rights_evidence_url:"",commercial_reuse_basis_text:"",commercial_reuse_permitted:false,season_number:"",episode_number:"",season_count:"",episode_count:"",chapter_count:"",creator:"",license:"",credit:"",status:"soon",published:true,requires_premium:false,audio_tracks_json:"[]",subtitle_tracks_json:"[]",audio_languages_text:"",has_latin_spanish:false,original_language:"",edition_language:"",storage_bucket:"",storage_path:"",storage_media_type:"",storage_file_name:""};
const sectionTargets=[{value:"movie",label:"Películas"},{value:"series",label:"Series"},{value:"anime",label:"Anime"},{value:"manga",label:"Manga"},{value:"podcast",label:"Podcasts"},{value:"documentary",label:"Documentales"},{value:"audiobook",label:"Audiolibros"},{value:"concert",label:"Películas de concierto"},{value:"short",label:"Cortometrajes"}];
export default function AdminPage(){
 const [supabase]=useState(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createBrowserClient(u,k):null});
 const [allowed,setAllowed]=useState<boolean|null>(null),[movies,setMovies]=useState<Movie[]>([]),[form,setForm]=useState(empty),[message,setMessage]=useState("Cargando panel…"),[busy,setBusy]=useState(false),[movieSyncBusy,setMovieSyncBusy]=useState(false),[audiobookSyncBusy,setAudiobookSyncBusy]=useState(false),[librivoxTrackBusy,setLibrivoxTrackBusy]=useState(false),[archiveSyncBusy,setArchiveSyncBusy]=useState(false),[entertainmentSyncBusy,setEntertainmentSyncBusy]=useState(false),[mediaFile,setMediaFile]=useState<File|null>(null),[mediaUploadBusy,setMediaUploadBusy]=useState(false),[mediaUploadProgress,setMediaUploadProgress]=useState(0),[mediaObjectPath,setMediaObjectPath]=useState("");
 const [sectionCounts,setSectionCounts]=useState(sectionTargets.map((section)=>({...section,count:0})));const [sectionAvailableCounts,setSectionAvailableCounts]=useState(sectionTargets.map((section)=>({...section,count:0})));const [playbackSourceCounts,setPlaybackSourceCounts]=useState({direct:0,embedOnly:0,externalReader:0,withoutSource:0,total:0,sampled:0,complete:true});
 const [archivePendingCount,setArchivePendingCount]=useState(0),[archiveDocumentaryPendingCount,setArchiveDocumentaryPendingCount]=useState(0),[archiveShortPendingCount,setArchiveShortPendingCount]=useState(0),[archiveRuntimeReviewBusy,setArchiveRuntimeReviewBusy]=useState(false),[archiveRuntimePendingCount,setArchiveRuntimePendingCount]=useState(0),[archiveRuntimeEligibleCount,setArchiveRuntimeEligibleCount]=useState(0);const [archiveBackfillStatus,setArchiveBackfillStatus]=useState<ArchiveBackfillStatus|null|undefined>(undefined);const [archiveBackfillStatusError,setArchiveBackfillStatusError]=useState<string|null>(null);
 const [librivoxSpanishCount,setLibrivoxSpanishCount]=useState(0),[librivoxLatinCount,setLibrivoxLatinCount]=useState(0),[librivoxTracksReadyCount,setLibrivoxTracksReadyCount]=useState(0),[librivoxTracksPendingCount,setLibrivoxTracksPendingCount]=useState(0);
 const [librivoxPreviewBooks,setLibrivoxPreviewBooks]=useState<LibriVoxPreviewBook[]>([]);
 const [librivoxRecoveryOffset,setLibrivoxRecoveryOffset]=useState<{blockedOffset:number;nextOffset:number}|null>(null);
 const [wikidataRecoveryOffset,setWikidataRecoveryOffset]=useState<{blockedOffset:number;nextOffset:number}|null>(null);
 const [catalogPage,setCatalogPage]=useState(1),[catalogTotal,setCatalogTotal]=useState(0),[premiumUpdatingId,setPremiumUpdatingId]=useState<string|null>(null);
 const load=useCallback(async()=>{if(!supabase){setMessage("Falta conexión con Supabase.");return}const {data:{user}}=await supabase.auth.getUser();if(!user){setAllowed(false);setMessage("Inicia sesión con una cuenta administradora.");return}const {data:p,error:pe}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(pe||p?.role!=="admin"){setAllowed(false);setMessage("Esta cuenta no tiene permisos de administración.");return}setAllowed(true);const [listResult,countResults,availabilityResults,sourceAuditResult,archivePendingResult,archiveDocumentaryPendingResult,archiveShortPendingResult,librivoxSpanishResult,librivoxLatinResult,librivoxTracksReadyResult,librivoxTrackStatusResult,archiveRuntimePendingResult,archiveRuntimeEligibleResult]=await Promise.all([supabase.from("movies").select("id,title,synopsis,genre,release_year,status,published,content_type,requires_premium,has_latin_spanish,content_metadata,video_url,fallback_video_url,audio_url,audio_tracks",{count:"exact"}).order("created_at",{ascending:false}).range((catalogPage-1)*PAGE_SIZE,catalogPage*PAGE_SIZE-1),Promise.all(sectionTargets.map((section)=>supabase.from("movies").select("id",{count:"exact",head:true}).eq("published",true).eq("content_type",section.value))),Promise.all(sectionTargets.map((section)=>supabase.from("movies").select("id",{count:"exact",head:true}).eq("published",true).eq("status","available").eq("content_type",section.value))),supabase.from("movies").select("video_url,fallback_video_url,audio_url,reader_url,audio_tracks,content_metadata",{count:"exact"}).eq("published",true).eq("status","available").range(0,999),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"internet_archive"}).eq("published",false),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"internet_archive"}).eq("content_type","documentary").eq("published",false),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"internet_archive"}).eq("content_type","short").eq("published",false),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"librivox"}).eq("content_metadata->>source_language","Spanish"),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"librivox"}).eq("has_latin_spanish",true),supabase.from("movies").select("id",{count:"exact",head:true}).contains("content_metadata",{catalog_provider:"librivox"}).or("audio_url.not.is.null,has_playable_audio_track.eq.true"),supabase.from("movies").select("id,title,audio_tracks").eq("content_type","audiobook").contains("content_metadata",{catalog_provider:"librivox"}).eq("content_metadata->>source_language","Spanish").order("title",{ascending:true}).limit(200),supabase.from("movies").select("id",{count:"exact",head:true}).eq("published",false).eq("content_type","documentary").eq("content_metadata->>catalog_provider","internet_archive").eq("content_metadata->>runtime_review_required","true"),supabase.from("movies").select("id",{count:"exact",head:true}).eq("published",false).eq("content_type","documentary").eq("content_metadata->>catalog_provider","internet_archive").eq("content_metadata->>runtime_review_required","true").or("content_metadata->>runtime_review_attempted_at.is.null,content_metadata->>runtime_review_attempted_at.lt."+new Date(Date.now()-24*60*60*1000).toISOString())]);if(listResult.error){setMessage(listResult.error.message);return}const countError=countResults.find((result)=>result.error);const availabilityError=availabilityResults.find((result)=>result.error);const extraCountError=sourceAuditResult.error||archivePendingResult.error||archiveDocumentaryPendingResult.error||archiveShortPendingResult.error||librivoxSpanishResult.error||librivoxLatinResult.error||librivoxTracksReadyResult.error||librivoxTrackStatusResult.error||archiveRuntimePendingResult.error||archiveRuntimeEligibleResult.error;if(countError?.error||availabilityError?.error||extraCountError){setMessage("No se pudieron actualizar los contadores: "+(countError?.error?.message||availabilityError?.error?.message||archivePendingResult.error?.message||librivoxSpanishResult.error?.message||librivoxLatinResult.error?.message||librivoxTracksReadyResult.error?.message));return}setArchivePendingCount(archivePendingResult.count||0);setArchiveDocumentaryPendingCount(archiveDocumentaryPendingResult.count||0);setArchiveShortPendingCount(archiveShortPendingResult.count||0);setArchiveRuntimePendingCount(archiveRuntimePendingResult.count||0);setArchiveRuntimeEligibleCount(archiveRuntimeEligibleResult.count||0);setLibrivoxSpanishCount(librivoxSpanishResult.count||0);setLibrivoxLatinCount(librivoxLatinResult.count||0);setLibrivoxTracksReadyCount(librivoxTracksReadyResult.count||0);setLibrivoxTracksPendingCount((librivoxTrackStatusResult.data||[]).filter((book)=>!Array.isArray(book.audio_tracks)||book.audio_tracks.length===0).length);setLibrivoxPreviewBooks((librivoxTrackStatusResult.data||[]).filter((book)=>Array.isArray(book.audio_tracks)&&book.audio_tracks.length>0).slice(0,8));setMovies(listResult.data||[]);setCatalogTotal(listResult.count||0);setSectionCounts(sectionTargets.map((section,index)=>({...section,count:countResults[index].count||0})));setSectionAvailableCounts(sectionTargets.map((section,index)=>({...section,count:availabilityResults[index].count||0})));const sourceRows=sourceAuditResult.data||[];const sourceCounts=sourceRows.reduce((counts,movie)=>{const metadata=movie.content_metadata&&typeof movie.content_metadata==="object"?movie.content_metadata as Record<string,unknown>:null;const direct=Boolean(getSafeVideoUrl(movie.video_url)||getSafeVideoUrl(movie.fallback_video_url)||getSafeAudioUrl(movie.audio_url)||(Array.isArray(movie.audio_tracks)&&movie.audio_tracks.some((track)=>track&&typeof track==="object"&&!Array.isArray(track)&&getSafeAudioUrl((track as Record<string,unknown>).url)))||Boolean(parseNoirStorageReference(metadata)));const embed=Boolean(getSafeExternalEmbedUrl(metadata?.external_embed_url));const reader=Boolean(getSafeExternalPageUrl(movie.reader_url));if(direct)counts.direct++;else if(embed)counts.embedOnly++;else if(reader)counts.externalReader++;else counts.withoutSource++;return counts;},{direct:0,embedOnly:0,externalReader:0,withoutSource:0});setPlaybackSourceCounts({...sourceCounts,total:sourceAuditResult.count||sourceRows.length,sampled:sourceRows.length,complete:(sourceAuditResult.count||0)<=sourceRows.length});try{const response=await fetch("/api/catalog/archive-sync?section=short&mode=backfill",{cache:"no-store"});const status=await response.json().catch(()=>({}));if(response.ok){setArchiveBackfillStatus(status.checkpoint??null);setArchiveBackfillStatusError(null)}else{setArchiveBackfillStatus(undefined);setArchiveBackfillStatusError(typeof status.error==="string"?status.error:"No se pudo consultar el estado de recuperación histórica (HTTP "+response.status+").")}}catch(error){setArchiveBackfillStatus(undefined);setArchiveBackfillStatusError(error instanceof Error?error.message:"No se pudo consultar el estado de recuperación histórica.")}setMessage("Panel conectado. Los cambios y los contadores se consultan directamente en Supabase.")},[supabase,catalogPage]);
 useEffect(()=>{void load()},[load]);
 async function save(e:React.FormEvent){
  e.preventDefault();
  if(!supabase||busy)return;

  const mediaSources=[
   ["vídeo",form.video_url],
   ["audio",form.audio_url],
   ["lector",form.reader_url],
   ["reproductor embebido",form.external_embed_url],
  ] as const;
  for(const [label,value] of mediaSources){
   if(!value.trim())continue;
   try{
    if(new URL(value.trim()).protocol!=="https:")throw new Error("HTTPS requerido");
   }catch{
    setMessage("La fuente de "+label+" debe ser una URL HTTPS válida.");
    return;
   }
  }

  if(form.reader_url.trim()&&!getSafeExternalPageUrl(form.reader_url)){
   setMessage("El enlace del lector o fuente debe usar HTTPS y un host público válido, sin IP directa, localhost, intranet ni puertos explícitos.");
   return;
  }

  if(form.rights_evidence_url.trim()&&!isSafePublicHttpsEvidenceUrl(form.rights_evidence_url)){
   setMessage("La evidencia de derechos debe usar HTTPS y un host DNS público válido; no se aceptan IP directas, localhost, intranet ni puertos explícitos.");
   return;
  }

  if(form.video_url.trim()&&!getSafeVideoUrl(form.video_url)){
   setMessage("El vídeo debe ser un archivo HTTPS MP4 o WebM directo, no una página web.");
   return;
  }
  if(form.audio_url.trim()&&!getSafeAudioUrl(form.audio_url)){
   setMessage("El audio debe ser un archivo HTTPS MP3, M4A, M4B, OGG, OPUS o WAV directo.");
   return;
  }

  if(form.external_embed_url.trim()&&!getSafeExternalEmbedUrl(form.external_embed_url)){
   setMessage("El reproductor embebido debe usar una ruta oficial de YouTube No-Cookie, Vimeo, Archive.org o Blender Video.");
   return;
  }

  const rightsEvidenceUrl=form.rights_evidence_url.trim();
  const commercialReuseBasis=form.commercial_reuse_basis_text.trim();
  if(form.commercial_reuse_permitted){
   if(!form.license.trim()||!rightsEvidenceUrl||commercialReuseBasis.length<40){
    setMessage("Para autorizar la reproducción debes indicar la licencia, la URL HTTPS de evidencia y un fundamento concreto de al menos 40 caracteres que cubra la copia y sus componentes.");
    return;
   }
   try{
    if(new URL(rightsEvidenceUrl).protocol!=="https:")throw new Error("HTTPS requerido");
   }catch{
    setMessage("La evidencia de derechos debe ser una URL HTTPS válida.");
    return;
   }
  }

  let audioTracks:unknown,subtitleTracks:unknown;
  try{
   audioTracks=JSON.parse(form.audio_tracks_json);
   subtitleTracks=JSON.parse(form.subtitle_tracks_json);
   if(!Array.isArray(audioTracks)||!Array.isArray(subtitleTracks))throw new Error("Las pistas deben ser listas JSON.");
  }catch{
   setMessage("Revisa el JSON de las pistas de audio y subtítulos.");
   return;
  }

  const hasInvalidAudioTrack=Array.isArray(audioTracks)&&audioTracks.some((track:unknown)=>{
   if(!track||typeof track!=="object"||Array.isArray(track)||!("url" in track))return true;
   return !getSafeAudioUrl((track as {url:unknown}).url);
  });
  if(hasInvalidAudioTrack){
   setMessage("Todas las pistas de audio deben tener un archivo HTTPS MP3, M4A, M4B, OGG, OPUS o WAV directo.");
   return;
  }

  const storageFieldsPresent=Boolean(form.storage_bucket||form.storage_path||form.storage_media_type||form.storage_file_name);
  const uploadedMedia=storageFieldsPresent?parseNoirStorageReference({storage_bucket:form.storage_bucket,storage_path:form.storage_path,storage_media_type:form.storage_media_type}):null;
  if(storageFieldsPresent&&!uploadedMedia){setMessage("El archivo privado no tiene una referencia válida. Vuelve a subirlo desde este panel.");return}

  setBusy(true);
  setMessage("Guardando…");
  const base:Record<string,unknown>={...form};
  delete base.audio_tracks_json;
  delete base.subtitle_tracks_json;
  delete base.audio_languages_text;
  delete base.edition_language;
  delete base.external_embed_url;
  delete base.rights_evidence_url;
  delete base.commercial_reuse_permitted;
  delete base.commercial_reuse_basis_text;
  delete base.storage_bucket;
  delete base.storage_path;
  delete base.storage_media_type;
  delete base.storage_file_name;

  const playableAudioTracks=Array.isArray(audioTracks)?audioTracks.filter((track:unknown)=>{
   if(!track||typeof track!=="object"||!("url" in track)||typeof track.url!=="string")return false;
   return Boolean(getSafeAudioUrl(track.url));
  }):[];
  const hasPlayableAudioTrack=playableAudioTracks.length>0;
  const playableSubtitleTracks=normalizeSafeSubtitleTracks(subtitleTracks);
  const languageCoverageInput={
   contentType:form.content_type,
   hasLatinSpanish:form.has_latin_spanish,
   editionLanguage:form.edition_language,
   audioLanguages:form.audio_languages_text.split(",").map((value)=>value.trim()).filter(Boolean),
   audioTracks:playableAudioTracks,
   subtitleTracks:playableSubtitleTracks,
  };
  const hasVerifiedLatinAudio=hasLatinSpanishAudio(languageCoverageInput);
  if(form.has_latin_spanish&&!hasVerifiedLatinAudio){
   setMessage("Para confirmar Audio Latino debes declarar un código regional latinoamericano (por ejemplo es-419 o es-MX) o adjuntar una pista de audio directa verificada.");
   setBusy(false);
   return;
  }
  if(form.content_type==="manga"&&form.published&&form.status==="available"&&!isLatinSpanishLanguage(form.edition_language)){
   setMessage("Para publicar manga debes confirmar el idioma de esta edición con una variante latinoamericana explícita, como es-419 o es-MX. El idioma original de la obra no sustituye este dato.");
   setBusy(false);
   return;
  }
  if(form.published&&form.status==="available"&&!hasRequiredLanguageCoverage(languageCoverageInput)){
   setMessage("No se puede publicar como disponible: este contenido necesita audio latino comprobado o, si es audiovisual, subtítulos en español válidos.");
   setBusy(false);
   return;
  }
  const embedUrl=form.external_embed_url.trim();
  const safeEmbedUrl=getSafeExternalEmbedUrl(embedUrl);
  const hasInternalMediaSource=Boolean(getSafeVideoUrl(form.video_url)||getSafeAudioUrl(form.audio_url)||safeEmbedUrl||hasPlayableAudioTrack||uploadedMedia);
  if(form.requires_premium&&(
   !form.published||
   form.status!=="available"||
   !form.commercial_reuse_permitted||
   !form.license.trim()||
   !rightsEvidenceUrl||
   commercialReuseBasis.length<40||
   !hasInternalMediaSource
  )){
   setMessage("NOIR PREMIUM requiere publicar el título como disponible, añadir vídeo/audio/reproductor HTTPS y completar la licencia, URL HTTPS de evidencia y fundamento específico de derechos (mínimo 40 caracteres).");
   setBusy(false);
   return;
  }
  const contentMetadata:Record<string,unknown>={};
  if(embedUrl)contentMetadata.external_embed_url=embedUrl;
  if(rightsEvidenceUrl)contentMetadata.rights_evidence_url=rightsEvidenceUrl;
  if(form.content_type==="manga"&&form.edition_language.trim())contentMetadata.edition_language=form.edition_language.trim();
  if(uploadedMedia){
   contentMetadata.storage_bucket=uploadedMedia.bucket;
   contentMetadata.storage_path=uploadedMedia.path;
   contentMetadata.storage_media_type=uploadedMedia.kind;
   contentMetadata.storage_file_name=form.storage_file_name.trim()||null;
  }
  if(form.commercial_reuse_permitted){
   contentMetadata.commercial_reuse_permitted=true;
   contentMetadata.rights_checked_on=new Date().toISOString().slice(0,10);
   contentMetadata.license_basis=form.license.trim();
   contentMetadata.license_url=rightsEvidenceUrl;
   contentMetadata.source_page_url=rightsEvidenceUrl;
   contentMetadata.commercial_reuse_basis=commercialReuseBasis;

  }

  const hasSource=Boolean(getSafeVideoUrl(form.video_url)||getSafeAudioUrl(form.audio_url)||form.reader_url||safeEmbedUrl||hasPlayableAudioTrack||uploadedMedia);
  const savedStatus=form.status==="available"&&!hasSource?"soon":form.status;
  // Keep the catalogue's Upcoming vs Source Pending filters in sync with the
  // editor's single "En preparación" state. An unverified source is pending,
  // not an announced release date.
  if(savedStatus==="soon")contentMetadata.catalog_availability="source_pending";
  const payload={
   ...base,
   status:savedStatus,
   release_year:form.release_year?Number(form.release_year):null,
   original_language:form.original_language.trim()||null,
   video_url:form.video_url.trim()||null,
   audio_url:form.audio_url.trim()||null,
   reader_url:form.reader_url.trim()||null,
   season_number:form.season_number?Number(form.season_number):null,
   episode_number:form.episode_number?Number(form.episode_number):null,
   season_count:form.season_count?Number(form.season_count):null,
   episode_count:form.episode_count?Number(form.episode_count):null,
   chapter_count:form.chapter_count?Number(form.chapter_count):null,
   audio_tracks:playableAudioTracks,
   has_latin_spanish:hasVerifiedLatinAudio,
   subtitle_tracks:playableSubtitleTracks,
   audio_languages:form.audio_languages_text.split(",").map((v)=>v.trim()).filter(Boolean),
   content_metadata:contentMetadata,
   catalog_source:rightsEvidenceUrl||null,
  };

  const {error}=await supabase.from("movies").insert(payload);
  setBusy(false);
  if(error){setMessage(error.message);return}
  setForm(empty);
  setMediaFile(null);
  setMediaObjectPath("");
  setMediaUploadProgress(0);
  setMessage(uploadedMedia?"Archivo subido y vinculado a la ficha. La reproducción pública sigue sujeta a la verificación de derechos.":form.commercial_reuse_permitted
   ? "Contenido guardado. La revisión de derechos y su evidencia quedaron registradas."
   : savedStatus==="soon"&&form.status==="available"
    ? "Contenido guardado como en preparación: falta registrar una fuente multimedia o lectora."
    : "Contenido guardado sin habilitar reproducción pública; los derechos siguen pendientes de verificación.");
  await load();
 }
 async function togglePremium(movie:Movie){
  if(!supabase||premiumUpdatingId)return;
  const next=!movie.requires_premium;
  if(next&&!canMarkPremium(movie)){
   setMessage("No se puede marcar Premium: el título debe estar publicado y disponible, tener una fuente multimedia segura, contar con permiso comercial, fundamento específico, licencia y evidencia HTTPS, y no mantener notas de revisión de derechos pendientes.");
   return;
  }
  setPremiumUpdatingId(movie.id);
  setMessage(next?"Marcando contenido como NOIR PREMIUM…":"Retirando la exclusividad Premium…");
  const {error}=await supabase.from("movies").update({requires_premium:next}).eq("id",movie.id);
  setPremiumUpdatingId(null);
  if(error){setMessage("No se pudo cambiar el acceso Premium: "+error.message);return}
  await load();
 }
 async function syncCatalog(startOffset?:number,expectedOffset?:number){
  if(!supabase||movieSyncBusy)return;
  setMovieSyncBusy(true);
  const maxBatches=5;
  let batches=0;
  let fetched=0;
  let imported=0;
  let updated=0;
  let importedSoFar=0;
  let complete=false;
  let failure="";
  try{
   // One press drains up to five ordinary 20-row pages. Recovery offsets are
   // only applied to the first request; each later page uses the saved cursor.
   for(let batch=0;batch<maxBatches;batch++){
    setMessage("Wikidata · películas · lote "+(batch+1)+" de "+maxBatches+" · "+fetched+" fichas revisadas…");
    const recoveryQuery=batch===0&&startOffset!==undefined&&expectedOffset!==undefined
     ? "?offset="+encodeURIComponent(String(startOffset))+"&expected_offset="+encodeURIComponent(String(expectedOffset))
     : "";
    const response=await fetch("/api/catalog/sync"+recoveryQuery,{method:"POST"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
     const nextOffset=data?.recovery?.nextOffset;
     const blockedOffset=data?.recovery?.offset;
     if(response.status===409&&data?.code==="stale-checkpoint"){
      setWikidataRecoveryOffset(null);
     }else if(response.status===409&&data?.code==="invalid-provider-page"&&Number.isSafeInteger(blockedOffset)&&blockedOffset>=0&&Number.isSafeInteger(nextOffset)&&nextOffset>blockedOffset){
      setWikidataRecoveryOffset({blockedOffset,nextOffset});
     }
     throw new Error(data.detail||data.error||"No se pudo iniciar la importación.");
    }
    if(batch===0)setWikidataRecoveryOffset(null);
    batches++;
    imported+=Number(data.importedThisBatch)||0;
    updated+=Number(data.updatedThisBatch)||0;
    const total=Number(data.importedSoFar);
    if(Number.isFinite(total))importedSoFar=total;
    complete=Boolean(data.complete);
    const currentOffset=Number(data.offset);
    const nextOffset=Number(data.nextOffset);
    const pageSize=Number.isSafeInteger(currentOffset)&&Number.isSafeInteger(nextOffset)?Math.max(0,nextOffset-currentOffset):0;
    fetched+=pageSize;
    if(complete||pageSize===0)break;
    if(batch<maxBatches-1)await new Promise(resolve=>setTimeout(resolve,2000));
   }
  }catch(error){
   failure=error instanceof Error?error.message:"Error de conexión con el catálogo.";
  }finally{
   try{await load()}catch{}
   if(failure){
    setMessage("Importación de películas detenida tras "+batches+" lote(s): "+fetched+" fichas revisadas, "+imported+" nuevas, "+updated+" actualizadas, "+importedSoFar.toLocaleString("es-CO")+" acumuladas. "+failure+" El cursor se conserva; puedes reintentar o revisar el salto solo si aparece una página inválida.");
   }else if(complete){
    setMessage("Importación de películas completada: "+importedSoFar.toLocaleString("es-CO")+" fichas Wikidata registradas. No se asignaron vídeos.");
   }else{
    setMessage("Wikidata · películas: "+fetched+" fichas revisadas en "+batches+" lotes · "+imported+" nuevas · "+updated+" actualizadas · "+importedSoFar.toLocaleString("es-CO")+" acumuladas. Pulsa de nuevo para continuar.");
   }
   setMovieSyncBusy(false);
  }
 }
 async function syncAudiobooks(startOffset?:number,expectedOffset?:number){
  if(!supabase||audiobookSyncBusy)return;
  const publishedAudiobooks=sectionCounts.find((section)=>section.value==="audiobook")?.count||0;
  if(publishedAudiobooks>=10000){
   setMessage("Meta alcanzada: "+publishedAudiobooks.toLocaleString("es-CO")+" fichas de audiolibros publicadas. No se iniciará otra importación de LibriVox.");
   return;
  }
  setAudiobookSyncBusy(true);
  const maxBatches=5;
  let batches=0, fetched=0, imported=0, importedSoFar=0, complete=false;
  let failure="";
  try{
   for(let batch=0;batch<maxBatches;batch++){
    setMessage("Consultando LibriVox · lote "+(batch+1)+" de "+maxBatches+"…");
    const recoveryQuery=batch===0&&startOffset!==undefined&&expectedOffset!==undefined
     ? "&offset="+encodeURIComponent(String(startOffset))+"&expected_offset="+encodeURIComponent(String(expectedOffset))
     : "";
    let response=await fetch("/api/catalog/sync?source=librivox"+recoveryQuery,{method:"POST"});
    let data=await response.json().catch(()=>({}));
    if(response.status===429){
     const retryAfter=Number(data.retryAfterSeconds);
     if(Number.isSafeInteger(retryAfter)&&retryAfter>0&&retryAfter<=20){
      setMessage("LibriVox pidió una pausa de "+retryAfter+" segundos. Se conservará el lote y se reintentará automáticamente…");
      await new Promise(resolve=>setTimeout(resolve,retryAfter*1000));
      response=await fetch("/api/catalog/sync?source=librivox"+recoveryQuery,{method:"POST"});
      data=await response.json().catch(()=>({}));
     }
    }
    if(!response.ok){
     const nextOffset=data?.recovery?.nextOffset;
     const blockedOffset=data?.recovery?.offset;
     if(response.status===409&&data?.code==="stale-checkpoint"){
      setLibrivoxRecoveryOffset(null);
     }else if(response.status===409&&Number.isSafeInteger(blockedOffset)&&blockedOffset>=0&&Number.isSafeInteger(nextOffset)&&nextOffset>blockedOffset){
      setLibrivoxRecoveryOffset({blockedOffset,nextOffset});
     }
     throw new Error(data.error||data.detail||"No se pudo importar LibriVox.");
    }
    if(batch===0)setLibrivoxRecoveryOffset(null);
    batches++;
    fetched+=Number(data.fetchedThisBatch)||0;
    imported+=Number(data.importedThisBatch)||0;
    importedSoFar=Number(data.importedSoFar)||importedSoFar;
    complete=Boolean(data.complete);
    if(complete||!Number(data.fetchedThisBatch))break;
    if(batch<maxBatches-1){
     setMessage("Esperando 4 segundos para respetar el límite de consultas de LibriVox…");
     await new Promise(resolve=>setTimeout(resolve,4000));
    }
   }
  }catch(error){
   failure=error instanceof Error?error.message:"Error de conexión con LibriVox.";
  }finally{
   // A panel refresh failure must not leave the audiobook import lock stuck.
   try{await load()}catch{setMessage("Importación terminada, pero no se pudo actualizar el panel. Recarga para ver los contadores.")}
   if(failure){
    setMessage("Importación detenida tras "+batches+" lote(s): "+fetched+" revisados, "+imported+" nuevos. "+failure);
   }else if(complete){
    setMessage("LibriVox completado: "+importedSoFar+" audiolibros incorporados al catálogo como fichas externas.");
   }else{
    setMessage("LibriVox: "+fetched+" fichas revisadas en "+batches+" lotes · "+imported+" nuevas · "+importedSoFar+" acumuladas. Puedes pulsar de nuevo para continuar.");
   }
   setAudiobookSyncBusy(false);
  }
 }
 async function syncLibriVoxTracks(){
  if(!supabase||librivoxTrackBusy)return;
  setLibrivoxTrackBusy(true);
  setMessage("Preparando pistas oficiales de LibriVox en español · inicio automático de grupos de 3…");
  let booksUpdated=0;
  let tracksAdded=0;
  let remaining=0;
  let batches=0;
  const failedTitles=new Set<string>();
  try{
   // One tap drains the pending queue in bounded batches. Each server request
   // remains small enough for Vercel's function timeout and LibriVox rate limit.
   for(let batch=0;batch<40;batch++){
    setMessage("LibriVox · preparando lote "+(batch+1)+" de hasta 40… · "+booksUpdated+" audiolibro(s) guardados.");
    let response=await fetch("/api/catalog/sync?source=librivox-tracks",{method:"POST"});
    let data=await response.json().catch(()=>({}));
    if(response.status===429){
     const retryAfter=Number(data.retryAfterSeconds);
     if(Number.isSafeInteger(retryAfter)&&retryAfter>0&&retryAfter<=20){
      setMessage("LibriVox pidió una pausa de "+retryAfter+" segundos para sus pistas. Se conservará la ficha y se reintentará…");
      await new Promise(resolve=>setTimeout(resolve,retryAfter*1000));
      response=await fetch("/api/catalog/sync?source=librivox-tracks",{method:"POST"});
      data=await response.json().catch(()=>({}));
     }
    }
    if(!response.ok)throw new Error(data.error||data.detail||"No se pudo guardar el siguiente lote de pistas.");
    batches++;
    booksUpdated+=Number(data.booksUpdated)||0;
    tracksAdded+=Number(data.tracksAdded)||0;
    remaining=Number(data.remainingSpanishBooksWithoutTracks)||0;
    if(Array.isArray(data.failedBooks)){
     for(const item of data.failedBooks)if(item&&typeof item.title==="string")failedTitles.add(item.title);
    }
    if(remaining===0||!(Number(data.booksUpdated)>0))break;
    if(batch<39){setMessage("Esperando 4 segundos para respetar el límite de LibriVox…");await new Promise(resolve=>setTimeout(resolve,4000));}
   }
   await load();
   const failures=failedTitles.size
    ?" · Requieren revisión del proveedor: "+Array.from(failedTitles).join(", ")
    :"";
   if(remaining===0){
    setMessage("LibriVox: proceso terminado · "+booksUpdated+" audiolibro(s) preparados · "+tracksAdded+" pistas oficiales registradas · "+batches+" lote(s)."+failures+" Las pistas quedan solo en vista previa administrativa; no se habilita reproducción pública ni se certifica español latino.");
   }else{
    setMessage("LibriVox: "+booksUpdated+" audiolibro(s) preparados · "+tracksAdded+" pistas registradas · "+remaining+" pendientes tras "+batches+" lote(s)."+failures+" No se publicaron pistas ni se cambiaron los permisos de derechos.");
   }
  }catch(error){
   await load().catch(()=>undefined);
   setMessage("Importación de LibriVox detenida tras "+batches+" lote(s): "+booksUpdated+" audiolibro(s) preparados, "+tracksAdded+" pistas registradas y "+remaining+" pendientes. "+(error instanceof Error?error.message:"Error de conexión."));
  }finally{setLibrivoxTrackBusy(false)}
 }
 async function syncEntertainmentSection(section:"anime"|"manga"|"series"|"podcast"|"concert"){
  if(!supabase||entertainmentSyncBusy)return;
  setEntertainmentSyncBusy(true);
  const labels:Record<typeof section,string>={anime:"anime",manga:"manga",series:"series",podcast:"podcasts",concert:"películas de concierto"};
  const label=labels[section];
  let batches=0;
  let fetched=0;
  let imported=0;
  let importedSoFar=0;
  let complete=false;
  let failure="";
  try{
   // One tap processes up to ten bounded 20-record requests. Each request
   // remains isolated under the serverless timeout and respects Wikidata pacing.
   for(let batch=0;batch<10;batch++){
    setMessage("Wikidata CC0 · "+label+" · lote "+(batch+1)+" de hasta 10 · "+fetched+" fichas revisadas…");
    const response=await fetch("/api/catalog/entertainment-sync?section="+encodeURIComponent(section),{method:"POST"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
     const detail=typeof data.detail==="string"&&data.detail.trim()?": "+data.detail:"";
     throw new Error((data.error||"No se pudo importar el lote de "+label)+detail);
    }
    batches++;
    const fetchedThisBatch=Number(data.fetchedThisBatch)||0;
    fetched+=fetchedThisBatch;
    imported+=Number(data.importedThisBatch)||0;
    const total=Number(data.importedSoFar);
    if(Number.isFinite(total))importedSoFar=total;
    complete=Boolean(data.complete);
    if(complete||fetchedThisBatch===0)break;
    if(batch<9)await new Promise(resolve=>setTimeout(resolve,2000));
   }
  }catch(error){
   failure=error instanceof Error?error.message:"Error de conexión con Wikidata.";
  }finally{
   try{await load()}catch{}
   if(failure){
    setMessage("Importación de "+label+" detenida tras "+batches+" lote(s): "+fetched+" fichas revisadas, "+imported+" nuevas, "+importedSoFar+" acumuladas. "+failure+" Puedes reintentar; el checkpoint evita repetir las fichas ya guardadas.");
   }else if(complete){
    setMessage("Importación de "+label+" completada: "+importedSoFar.toLocaleString("es-CO")+" fichas de metadatos. No se importaron archivos ni se habilitó reproducción.");
   }else{
    setMessage("Wikidata · "+label+": "+fetched+" fichas revisadas en "+batches+" lotes · "+imported+" nuevas · "+importedSoFar.toLocaleString("es-CO")+" acumuladas. Pulsa de nuevo para continuar. Los medios siguen sin importarse.");
   }
   setEntertainmentSyncBusy(false);
  }
 }

 async function syncArchiveSection(section:"documentary"|"short",mode:"normal"|"backfill"="normal"){
  if(!supabase||archiveSyncBusy||archiveRuntimeReviewBusy)return;
  setArchiveSyncBusy(true);
  const label=section==="documentary"?"documentales":"cortometrajes";
  const operationLabel=mode==="backfill"?"recuperación histórica de cortometrajes":label;
  const maxBatches=3;
  let batches=0,fetched=0,eligible=0,inserted=0,reclassified=0,runtimeChecked=0,runtimeTimeouts=0,runtimeUnavailable=0,unclassified=0,overLimit=0,total=0;
  let complete=false,failure="";
  setMessage("Consultando Internet Archive · "+operationLabel+" · hasta "+(maxBatches*20)+" fichas…");
  try{
   for(let batch=0;batch<maxBatches;batch++){
    const modeQuery=mode==="backfill"?"&mode=backfill":"";
    const response=await fetch("/api/catalog/archive-sync?section="+encodeURIComponent(section)+modeQuery,{method:"POST"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
     failure=data.error||"No se pudo importar desde Internet Archive.";
     break;
    }
    batches+=1;
    fetched+=Number(data.fetchedThisBatch)||0;
    eligible+=Number(data.eligibleThisBatch)||0;
    inserted+=Number(data.newlyInsertedThisBatch??data.importedThisBatch)||0;
    reclassified+=Number(data.reclassifiedThisBatch)||0;
    runtimeChecked+=Number(data.runtimeCheckedThisBatch)||0;
    runtimeTimeouts+=Number(data.runtimeTimeoutsThisBatch)||0;
    runtimeUnavailable+=Number(data.runtimeUnavailableThisBatch)||0;
    unclassified+=Number(data.unclassifiedThisBatch)||0;
    overLimit+=Number(data.overShortLimitThisBatch)||0;
    total=Number(data.importedSoFar)||total;
    complete=Boolean(data.complete);
    setMessage("Internet Archive · "+operationLabel+" · lote "+batches+"/"+maxBatches+" · "+fetched+" fichas consultadas · "+inserted+" nuevas · "+reclassified+" reclasificadas…");
    if(complete)break;
    if(batch+1<maxBatches)await new Promise(resolve=>setTimeout(resolve,500));
   }
   let runtimeReviewSummary="";
   let runtimeReviewFailure="";
   if(batches>0)await load();
   if(batches===0){
    setMessage(failure||"No se pudo importar desde Internet Archive.");
    return;
   }
   // Short-film pages may contain records whose duration was not returned by
   // Advanced Search. Those records are safely held as unpublished
   // documentaries; automatically review one 20-item runtime batch after a
   // short import so the next confirmed short films are reclassified without
   // requiring a second manual button press.
   if(section==="short"){
    try{
     const reviewResponse=await fetch("/api/catalog/archive-runtime-review",{method:"POST"});
     const reviewData=await reviewResponse.json().catch(()=>({}));
     if(!reviewResponse.ok){
      runtimeReviewFailure=reviewData.error||"No se pudo revisar la duración de los cortometrajes pendientes.";
     }else{
      runtimeReviewSummary=" Revisión automática de duración: "+(Number(reviewData.fetchedThisBatch)||0)+" fichas consultadas · "+(Number(reviewData.newlyClassifiedShorts)||0)+" cortometrajes confirmados · "+(Number(reviewData.confirmedDocumentaries)||0)+" documentales confirmados · "+(reviewData.hasRemainingPending?"quedan fichas pendientes de derechos o duración":"no quedan fichas pendientes de duración");
     }
    }catch(error){
     runtimeReviewFailure=error instanceof Error?error.message:"No se pudo revisar la duración.";
    }
    try{await load()}catch{}
   }
   const detail=eligible===0
    ?(section==="short"
      ?(unclassified>0
        ?"No se pudo confirmar la duración de "+unclassified+" fichas; se dejaron sin clasificar. "+overLimit+" superan los 30 minutos."
        :"Las "+overLimit+" fichas verificadas superan los 30 minutos y se clasifican como documentales.")
      :"No se encontró ninguna ficha con identificador y título válidos en estos lotes.")
    :inserted===0&&reclassified===0
     ?"Las fichas válidas ya estaban registradas; no se añadieron duplicados."
     :"Las fichas nuevas quedaron guardadas en el catálogo.";
   const continuation=failure
    ?" Se detuvo tras "+batches+" lote(s): "+failure
    :complete
     ?(mode==="backfill"?" Recuperación histórica completada.":" Importación de esta sección completada.")
     :" Se procesaron "+batches+" lote(s). Pulsa de nuevo para continuar.";
   setMessage("Internet Archive · "+operationLabel+": "+fetched+" consultadas · "+eligible+" válidas · "+inserted+" nuevas · "+reclassified+" reclasificadas · "+runtimeChecked+" fichas consultadas para duración · "+runtimeTimeouts+" consultas agotaron tiempo · "+runtimeUnavailable+" no disponibles · "+unclassified+" sin duración · "+total+" acumuladas. "+detail+continuation+runtimeReviewSummary+(runtimeReviewFailure?" La revisión automática de duración quedó pendiente: "+runtimeReviewFailure:"")+" Todas quedan ocultas al público, sin archivos ni reproducción, hasta completar la revisión de derechos.");
  }catch(error){
   if(batches>0){try{await load()}catch{}}
   const reason=error instanceof Error?error.message:"Error de conexión con Internet Archive.";
   setMessage("Proceso de "+operationLabel+" detenido tras "+batches+" lote(s): "+fetched+" fichas consultadas, "+inserted+" nuevas, "+total+" acumuladas. "+reason+" El checkpoint independiente conserva el avance confirmado.");
  }finally{setArchiveSyncBusy(false)}
 }

 async function reviewArchiveRuntimes(){
  if(!supabase||archiveRuntimeReviewBusy)return;
  const maxBatches=3;
  setArchiveRuntimeReviewBusy(true);
  let fetched=0,checked=0,shorts=0,documentaries=0,unresolved=0,unavailable=0,timedOut=0,conflicts=0,hasRemainingPending=archiveRuntimePendingCount>0,hasEligiblePending=archiveRuntimeEligibleCount>0;
  let completedBatches=0;
  let stoppedReason="";
  setMessage("Iniciando revisión Prelinger: hasta 60 fichas en esta ejecución…");
  try{
   for(let batch=1;batch<=maxBatches;batch++){
    setMessage("Revisión Prelinger · lote "+batch+" de "+maxBatches+"… "+fetched+" fichas consultadas hasta ahora.");
    const response=await fetch("/api/catalog/archive-runtime-review",{method:"POST"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
     stoppedReason=data.error||"No se pudo completar el siguiente lote.";
     break;
    }
    completedBatches++;
    fetched+=Number(data.fetchedThisBatch)||0;
    checked+=Number(data.checked)||0;
    shorts+=Number(data.newlyClassifiedShorts)||0;
    documentaries+=Number(data.confirmedDocumentaries)||0;
    unresolved+=Number(data.unresolved)||0;
    unavailable+=Number(data.unavailable)||0;
    timedOut+=Number(data.timedOut)||0;
    conflicts+=Number(data.updateConflicts)||0;
    hasRemainingPending=data.hasRemainingPending===true;
    hasEligiblePending=data.hasEligiblePending===true;
    if((Number(data.fetchedThisBatch)||0)===0||!hasEligiblePending)break;
    if(batch<maxBatches)await new Promise(resolve=>setTimeout(resolve,600));
   }
   try{await load()}catch{}
   if(completedBatches===0)throw new Error(stoppedReason||"No se pudo revisar el siguiente lote.");
   const continuation=!hasRemainingPending
    ?" No quedan fichas pendientes de duración."
    :!hasEligiblePending
     ?" Quedan fichas en espera; las fuentes que no respondieron se podrán reintentar después de 24 horas."
     :stoppedReason
      ?" La ejecución se detuvo: "+stoppedReason
      :" Pulsa de nuevo para continuar con los siguientes lotes.";
   setMessage("Revisión Prelinger: "+completedBatches+" lote(s) · "+fetched+" fichas consultadas · "+checked+" respuestas válidas · "+shorts+" cortometrajes clasificados · "+documentaries+" documentales confirmados · "+unresolved+" sin duración · "+unavailable+" fuentes no disponibles · "+timedOut+" tiempos agotados · "+conflicts+" conflictos de actualización."+continuation+" Las fichas siguen ocultas y sin reproducción hasta completar la revisión de derechos.");
  }catch(error){
   setMessage("Revisión de duraciones detenida: "+(error instanceof Error?error.message:"Error de conexión. No se publicaron fichas."));
  }finally{
   setArchiveRuntimeReviewBusy(false);
  }
 }

 async function uploadSelectedMedia(){
  if(!supabase||!mediaFile||mediaUploadBusy)return;
  const validation=validateCatalogMediaFile(mediaFile);
  if(!validation.ok){setMessage(validation.error);return}
  setMediaUploadBusy(true);
  setMediaUploadProgress(0);
  setMessage("Comprobando la sesión y preparando la carga privada…");
  try{
   const {data:{user},error:userError}=await supabase.auth.getUser();
   if(userError||!user){setMessage("Tu sesión expiró. Inicia sesión otra vez para subir archivos.");return}
   const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
   if(profileError||profile?.role!=="admin"){setMessage("Solo una cuenta administradora puede subir medios.");return}
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token){setMessage("No se encontró una sesión válida para Storage. Vuelve a iniciar sesión.");return}

   const pendingKey="noir-vault:pending-media:"+user.id;
   let objectPath=mediaObjectPath;
   if(!objectPath){
    try{
     const saved=JSON.parse(window.localStorage.getItem(pendingKey)||"null") as {name?:string;size?:number;lastModified?:number;path?:string}|null;
     if(saved&&saved.name===mediaFile.name&&saved.size===mediaFile.size&&saved.lastModified===mediaFile.lastModified&&typeof saved.path==="string")objectPath=saved.path;
    }catch{}
    if(!objectPath){
     objectPath=buildCatalogMediaObjectPath(user.id,mediaFile.name,crypto.randomUUID());
     try{window.localStorage.setItem(pendingKey,JSON.stringify({name:mediaFile.name,size:mediaFile.size,lastModified:mediaFile.lastModified,path:objectPath}))}catch{}
    }
    setMediaObjectPath(objectPath);
   }

   setMessage("Subiendo a la biblioteca privada…");
   await uploadCatalogMediaResumable({
    supabaseUrl:process.env.NEXT_PUBLIC_SUPABASE_URL||"",
    publishableKey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"",
    accessToken:session.access_token,
    bucket:NOIR_MEDIA_BUCKET,
    objectPath,
    file:mediaFile,
    onProgress:(progress)=>setMediaUploadProgress(progress.percentage),
   });
   setForm(current=>({...current,storage_bucket:NOIR_MEDIA_BUCKET,storage_path:objectPath,storage_media_type:validation.kind,storage_file_name:mediaFile.name}));
   try{window.localStorage.removeItem(pendingKey)}catch{}
   setMessage("Carga completada. El archivo quedó en Storage privado; guárdalo junto con la ficha y su evidencia de derechos.");
  }catch(error){
   setMessage("No se pudo terminar la carga: "+(error instanceof Error?error.message:"Error de conexión. Selecciona el mismo archivo para reanudarla."));
  }finally{setMediaUploadBusy(false)}
 }
 async function remove(id:string){if(!supabase||!window.confirm("¿Eliminar esta película del catálogo?"))return;const {error}=await supabase.from("movies").delete().eq("id",id);if(error){setMessage(error.message);return}setMessage("Película eliminada.");await load()}
 if(allowed===false)return <main className="section"><Link href="/">← NOIR VAULT</Link><h1>Administración</h1><p>{message}</p><a className="btn" href="/login?next=%2Fadmin">INICIAR SESIÓN</a></main>;
 return <main className="section" style={{maxWidth:1000,margin:"0 auto"}}><Link href="/">← NOIR VAULT</Link><h1>NOIR VAULT / ADMIN</h1><p>{message}</p>{allowed&&<>
 <section style={{padding:22,border:"1px solid #39332a",borderRadius:12,marginTop:24}}>
  <h2>Ampliar biblioteca</h2><p style={{opacity:.8}}>Fichas de Internet Archive importadas y pendientes de revisión: <strong>{archivePendingCount.toLocaleString("es-CO")}</strong>. Son metadatos internos, no archivos de vídeo reproducibles.</p><p style={{opacity:.8}}>Desglose oculto al público: <strong>{archiveDocumentaryPendingCount.toLocaleString("es-CO")}</strong> documentales y <strong>{archiveShortPendingCount.toLocaleString("es-CO")}</strong> cortometrajes. Estas fichas sí están guardadas en NOIR VAULT, pero no aparecen en la cartelera mientras se revisan los derechos de la copia exacta y de sus componentes. También se pueden revisar las duraciones que faltan para recuperar cortometrajes clasificados provisionalmente como documentales.</p><p style={{opacity:.72,fontSize:12}}>Revisión de duración: <strong>{archiveRuntimeEligibleCount.toLocaleString("es-CO")}</strong> disponibles ahora de <strong>{archiveRuntimePendingCount.toLocaleString("es-CO")}</strong> pendientes. Las fuentes que agotan el tiempo o no responden se vuelven a intentar después de 24 horas.</p>
  <p style={{opacity:.8}}>Películas y audiolibros ya tienen sus importadores. Documentales y cortometrajes incorporan fichas internas de Prelinger; no descargan vídeos. Se mantienen ocultas al público hasta verificar la licencia de la copia exacta y el permiso comercial para reutilizar también sus metadatos y descripciones. Anime, manga, series y podcasts ya cuentan con importación de metadatos CC0 desde Wikidata. La categoría adicional incorpora películas de concierto, no grabaciones de conciertos en general. Los vídeos y grabaciones no se importan ni se publican automáticamente.</p><p style={{opacity:.72,fontSize:12,marginTop:10}}>La recuperación histórica recorre los lotes antiguos con un checkpoint separado. Las fichas ya existentes se omiten o actualizan sin duplicarlas; el cursor de la importación normal no se reinicia.</p><p style={{opacity:.72,fontSize:12,marginTop:8}}>Estado de recuperación histórica: <strong>{archiveBackfillStatus===undefined?"No disponible":archiveBackfillStatus===null?"Sin iniciar":archiveBackfillStatus.completed?"Completada":archiveBackfillStatus.lockActive?"En ejecución":"Pendiente de continuar"}</strong>{archiveBackfillStatus!==undefined&&archiveBackfillStatus!==null?" · "+archiveBackfillStatus.nextOffset.toLocaleString("es-CO")+" resultados recorridos · "+archiveBackfillStatus.totalImported.toLocaleString("es-CO")+" fichas registradas (estimado)":""}{archiveBackfillStatusError?" · "+archiveBackfillStatusError:""}</p><div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}><button className="btn" type="button" onClick={()=>void syncArchiveSection("documentary")} disabled={archiveSyncBusy||archiveRuntimeReviewBusy}>{archiveSyncBusy?"IMPORTANDO…":"IMPORTAR HASTA 60 FICHAS DOCUMENTALES (3 LOTES)"}</button><button className="btn" type="button" onClick={()=>void syncArchiveSection("short")} disabled={archiveSyncBusy||archiveRuntimeReviewBusy}>{archiveSyncBusy?"IMPORTANDO…":"IMPORTAR CORTOMETRAJES + REVISAR DURACIÓN (HASTA 60 FICHAS)"}</button><button className="btn" type="button" onClick={()=>void syncArchiveSection("short","backfill")} disabled={archiveSyncBusy||archiveRuntimeReviewBusy}>{archiveSyncBusy?"RECUPERANDO…":"RECUPERAR LOTES HISTÓRICOS DE CORTOMETRAJES (HASTA 60 FICHAS)"}</button><button className="btn" type="button" onClick={()=>void reviewArchiveRuntimes()} disabled={archiveRuntimeReviewBusy||archiveSyncBusy||archiveRuntimeEligibleCount===0}>{archiveRuntimeReviewBusy?"REVISANDO DURACIONES…":archiveRuntimePendingCount===0?"DURACIONES PENDIENTES: 0":archiveRuntimeEligibleCount===0?"EN ESPERA · SIN DURACIONES DISPONIBLES":"REVISAR HASTA 60 DURACIONES PRELINGER ("+archiveRuntimeEligibleCount.toLocaleString("es-CO")+" DISPONIBLES)"}</button></div>
  <button className="btn" type="button" onClick={()=>void syncEntertainmentSection("anime")} disabled={entertainmentSyncBusy}>{entertainmentSyncBusy?"IMPORTANDO…":"IMPORTAR FICHAS DE ANIME (20)"}</button><button className="btn" type="button" onClick={()=>void syncEntertainmentSection("manga")} disabled={entertainmentSyncBusy}>{entertainmentSyncBusy?"IMPORTANDO…":"IMPORTAR FICHAS DE MANGA (20)"}</button><button className="btn" type="button" onClick={()=>void syncEntertainmentSection("series")} disabled={entertainmentSyncBusy}>{entertainmentSyncBusy?"IMPORTANDO…":"IMPORTAR FICHAS DE SERIES (20)"}</button><button className="btn" type="button" onClick={()=>void syncEntertainmentSection("podcast")} disabled={entertainmentSyncBusy}>{entertainmentSyncBusy?"IMPORTANDO…":"IMPORTAR FICHAS DE PODCASTS (20)"}</button><button className="btn" type="button" onClick={()=>void syncEntertainmentSection("concert")} disabled={entertainmentSyncBusy}>{entertainmentSyncBusy?"IMPORTANDO…":"IMPORTAR PELÍCULAS DE CONCIERTO (20)"}</button>
  <button className="btn" type="button" onClick={()=>void syncCatalog()} disabled={movieSyncBusy}>{movieSyncBusy?"IMPORTANDO CINE…":"IMPORTAR SIGUIENTES 100 FICHAS DE CINE (5 LOTES)"}</button>
  {wikidataRecoveryOffset!==null&&<div style={{marginTop:12}}>
   <p style={{opacity:.8,fontSize:12}}>Wikidata devolvió una página no vacía sin registros válidos. El checkpoint se conservó. Puedes saltar únicamente ese lote de 20 resultados; el salto queda guardado antes del siguiente intento.</p>
   <button className="btn" type="button" onClick={()=>{const recovery=wikidataRecoveryOffset;if(recovery&&window.confirm("¿Saltar la página bloqueada de Wikidata y continuar desde el offset "+recovery.nextOffset+"? Los registros de esa página no se importarán."))void syncCatalog(recovery.nextOffset,recovery.blockedOffset)}} disabled={movieSyncBusy}>SALTAR LOTE BLOQUEADO DE WIKIDATA</button>
  </div>}
  <p style={{opacity:.75,fontSize:12,marginTop:14}}>LibriVox: <strong>{(sectionCounts.find((section)=>section.value==="audiobook")?.count||0).toLocaleString("es-CO")}</strong> fichas de catálogo · <strong>{librivoxSpanishCount.toLocaleString("es-CO")}</strong> en español · <strong>{librivoxLatinCount.toLocaleString("es-CO")}</strong> con español latino verificado · <strong>{librivoxTracksReadyCount.toLocaleString("es-CO")}</strong> con pistas internas preparadas. Estas pistas no están publicadas ni habilitadas para reproducción; las fichas incluyen RSS oficial; la escucha sigue en el proveedor externo hasta verificar en Colombia los derechos del texto, la traducción y la grabación. LibriVox declara sus grabaciones de dominio público en Estados Unidos, pero advierte que pueden no serlo en otros países.</p>
  <p style={{opacity:.75,fontSize:12,marginTop:10}}>Vista previa interna: prepara los enlaces MP3 oficiales de LibriVox en grupos de tres. Pendientes de preparar: <strong>{librivoxTracksPendingCount.toLocaleString("es-CO")}</strong>. Las pistas solo quedan visibles para la cuenta administradora; no se autoriza su distribución ni se activa español latino.</p>
  <button className="btn" type="button" onClick={()=>void syncLibriVoxTracks()} disabled={librivoxTrackBusy||librivoxTracksPendingCount===0}>{librivoxTrackBusy?"PREPARANDO PISTAS…":librivoxTracksPendingCount===0?"PISTAS INTERNAS PREPARADAS · 0 PENDIENTES":"PREPARAR LOTE DE AUDIO EN ESPAÑOL ("+librivoxTracksPendingCount+" PENDIENTES)"}</button>
  <button className="btn" type="button" onClick={()=>void syncAudiobooks()} disabled={audiobookSyncBusy||(sectionCounts.find((section)=>section.value==="audiobook")?.count||0)>=10000}>{audiobookSyncBusy?"IMPORTANDO AUDIOLIBROS…":(sectionCounts.find((section)=>section.value==="audiobook")?.count||0)>=10000?"META DE AUDIOLIBROS ALCANZADA · "+(sectionCounts.find((section)=>section.value==="audiobook")?.count||0).toLocaleString("es-CO"):"IMPORTAR HASTA 500 FICHAS DE AUDIOLIBROS (5 LOTES DE 100)"}</button>
  {librivoxRecoveryOffset!==null&&<div style={{marginTop:12}}>
   <p style={{opacity:.8,fontSize:12}}>LibriVox devolvió una página sin fichas importables. El cursor se conservó. El salto solo estará disponible mientras el checkpoint original siga vigente; si otra sincronización avanza, deberás actualizar el panel.</p>
   <button className="btn" type="button" onClick={()=>{const recovery=librivoxRecoveryOffset;if(recovery&&window.confirm("¿Saltar el lote bloqueado y continuar desde el offset "+recovery.nextOffset+"? Los elementos de ese lote no se importarán."))void syncAudiobooks(recovery.nextOffset,recovery.blockedOffset)}} disabled={audiobookSyncBusy}>SALTAR LOTE BLOQUEADO Y CONTINUAR</button>
  </div>}
  {librivoxPreviewBooks.length>0&&<div style={{marginTop:18,padding:14,border:"1px solid #514633",borderRadius:10}}>
   <h3 style={{color:"#c7a675",margin:"0 0 8px"}}>ESCUCHA DE MUESTRA · SOLO ADMINISTRADOR</h3>
   <p style={{opacity:.78,fontSize:12}}>Muestras de pistas oficiales MP3 alojadas en Archive.org. Se transmiten al pulsar reproducir; NOIR VAULT no las copia ni las publica. Derechos territoriales pendientes: esta vista previa no autoriza distribución comercial ni confirma acento latino.</p>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
    {librivoxPreviewBooks.map((book)=>{const tracks=getLibriVoxPreviewTracks(book.audio_tracks).slice(0,2);if(!tracks.length)return null;return <div key={book.id} style={{padding:12,border:"1px solid #39332a",borderRadius:8,minWidth:0}}><strong>{book.title}</strong>{tracks.map((track)=><div key={track.url} style={{marginTop:10}}><small style={{display:"block",opacity:.78,marginBottom:4}}>{track.label}</small><audio controls preload="none" style={{display:"block",width:"100%"}}><source src={track.url} type="audio/mpeg"/>Tu navegador no puede reproducir esta pista.</audio></div>)}</div>})}
   </div>
  </div>}
 </section>
 <section style={{padding:22,border:"1px solid #39332a",borderRadius:12,marginTop:24}}>
  <h2>Meta por sección</h2>
  <p style={{opacity:.8}}>Objetivo de 10.000 fichas de catálogo por sección. El total incluye metadatos en preparación. La cifra de fichas «marcadas disponibles» solo cuenta registros con estado available; no sustituye la revisión de fuente, derechos y reproducción.</p><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,margin:"14px 0"}}>{[{label:"Archivo directo",count:playbackSourceCounts.direct},{label:"Embed oficial sin archivo directo",count:playbackSourceCounts.embedOnly},{label:"Lector externo",count:playbackSourceCounts.externalReader},{label:"Sin fuente reconocida",count:playbackSourceCounts.withoutSource}].map((item)=><div key={item.label} style={{padding:12,border:"1px solid #39332a",borderRadius:8}}><strong style={{display:"block",fontSize:22,color:"#c7a675"}}>{item.count.toLocaleString("es-CO")}</strong><small>{item.label}</small></div>)}</div><p style={{opacity:.65,fontSize:12}}>{playbackSourceCounts.complete?"Clasificación de "+playbackSourceCounts.total.toLocaleString("es-CO")+" fichas marcadas disponibles.":"Muestra parcial: "+playbackSourceCounts.sampled.toLocaleString("es-CO")+" de "+playbackSourceCounts.total.toLocaleString("es-CO")+" fichas disponibles."} Cuenta la fuente principal reconocida por NOIR VAULT; no comprueba que el proveedor responda ni que el vídeo se reproduzca en todos los dispositivos.</p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:14}}>
   {sectionCounts.map((section)=> <div key={section.value} style={{padding:13,border:"1px solid #39332a",borderRadius:8}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"baseline"}}><strong>{section.label}</strong><small>{section.count.toLocaleString("es-CO")} / 10.000 fichas</small></div><small style={{display:"block",marginTop:6,color:"#c7a675"}}>{(sectionAvailableCounts.find((entry)=>entry.value===section.value)?.count||0).toLocaleString("es-CO")} marcadas disponibles</small>
    <div style={{height:6,background:"#292a25",borderRadius:99,overflow:"hidden",marginTop:10}}><div style={{height:"100%",width:Math.min(100,section.count/10000*100)+"%",background:"#c7a675"}}/></div>
    <small style={{display:"block",marginTop:7,color:"#999"}}>{10000-section.count>0?"Faltan "+(10000-section.count).toLocaleString("es-CO"):"Meta alcanzada"}</small>
   </div>)}
  </div>
 </section>
 <section style={{padding:22,border:"1px solid #39332a",borderRadius:12,marginTop:24}}><h2>Agregar contenido</h2><div style={{padding:14,border:"1px solid #39332a",borderRadius:8,marginBottom:16}}><h3 style={{margin:"0 0 8px",color:"#c7a675"}}>SUBIR ARCHIVO MULTIMEDIA</h3><p style={{opacity:.8,fontSize:13}}>MP4, WebM, MP3, M4A, M4B, OGG, OPUS o WAV · máximo 50 MB por archivo. La carga usa bloques reanudables y queda privada hasta vincularla a una ficha con derechos verificados.</p><input type="file" accept="video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,audio/opus,audio/wav,audio/x-wav,.m4b" disabled={mediaUploadBusy} onChange={e=>{const file=e.target.files?.[0]||null;setMediaFile(file);setMediaObjectPath("");setMediaUploadProgress(0);setForm(current=>({...current,storage_bucket:"",storage_path:"",storage_media_type:"",storage_file_name:""}));if(file){const check=validateCatalogMediaFile(file);setMessage(check.ok?"Archivo seleccionado: "+file.name:"Archivo no admitido: "+check.error)}}}/><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginTop:10}}><button className="btn" type="button" disabled={!mediaFile||mediaUploadBusy} onClick={()=>void uploadSelectedMedia()}>{mediaUploadBusy?"SUBIENDO "+mediaUploadProgress+"%":"SUBIR ARCHIVO A NOIR VAULT"}</button>{mediaUploadBusy&&<span style={{fontSize:13}}>{mediaUploadProgress}%</span>}</div>{form.storage_path&&<p style={{marginTop:10,fontSize:12,color:"#9db98a"}}>Archivo privado adjunto: {form.storage_file_name}. Se guardará con la ficha al pulsar GUARDAR CONTENIDO.</p>}{mediaFile&&<p style={{marginTop:8,fontSize:12,opacity:.7}}>Seleccionado: {mediaFile.name} · {(mediaFile.size/1024/1024).toFixed(1)} MB. Si la conexión se interrumpe, vuelve a seleccionar el mismo archivo y pulsa subir para reanudar desde el último bloque confirmado.</p>}<small style={{display:"block",marginTop:8,opacity:.65}}>El plan gratuito de Storage tiene una cuota total limitada; 50 MB es el máximo por archivo, no el espacio total del catálogo.</small></div><form onSubmit={save} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
 <input required placeholder="Título" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
 <select value={form.content_type} onChange={e=>setForm({...form,content_type:e.target.value})}><option value="movie">Película</option><option value="series">Serie / episodio</option><option value="anime">Anime / episodio</option><option value="manga">Manga</option><option value="podcast">Podcast</option><option value="documentary">Documental</option><option value="audiobook">Audiolibro</option><option value="concert">Película de concierto</option><option value="short">Cortometraje</option></select>
 <input placeholder="Idioma original de la obra (p. ej. ja, en)" value={form.original_language} onChange={e=>setForm({...form,original_language:e.target.value.trim()})}/>
 <input placeholder="Idioma de esta edición manga (es-419, es-MX…)" value={form.edition_language} onChange={e=>setForm({...form,edition_language:e.target.value.trim()})}/>
 <input placeholder="Género" value={form.genre} onChange={e=>setForm({...form,genre:e.target.value})}/><input placeholder="Año" type="number" value={form.release_year} onChange={e=>setForm({...form,release_year:e.target.value})}/><input placeholder="Duración" value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})}/><input placeholder="Arte / clase visual" value={form.art} onChange={e=>setForm({...form,art:e.target.value})}/><input placeholder="URL de vídeo / episodio autorizado" type="url" value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})}/>
 <input placeholder="URL de audio (podcast / audiolibro)" type="url" value={form.audio_url} onChange={e=>setForm({...form,audio_url:e.target.value})}/>
 <input placeholder="URL de lector / capítulos autorizados" type="url" value={form.reader_url} onChange={e=>setForm({...form,reader_url:e.target.value})}/>
 <input placeholder="URL HTTPS del reproductor oficial embebido" type="url" value={form.external_embed_url} onChange={e=>setForm({...form,external_embed_url:e.target.value})}/>
 <input placeholder="URL HTTPS de licencia / autorización (evidencia)" type="url" value={form.rights_evidence_url} onChange={e=>setForm({...form,rights_evidence_url:e.target.value})}/>
 <textarea placeholder="Fundamento concreto de derechos (mín. 40 caracteres): titular, copia exacta, alcance comercial y revisión de música, voces, subtítulos, restauración u otros elementos de terceros." value={form.commercial_reuse_basis_text} onChange={e=>setForm({...form,commercial_reuse_basis_text:e.target.value})} style={{gridColumn:"1 / -1",minHeight:110}}/>
 <label style={{display:"flex",alignItems:"center",gap:8,gridColumn:"1 / -1"}}><input type="checkbox" checked={form.commercial_reuse_permitted} onChange={e=>setForm({...form,commercial_reuse_permitted:e.target.checked})}/> Confirmo que revisé y verifiqué los derechos de reproducción y uso comercial</label>
 <small style={{gridColumn:"1 / -1",opacity:.75}}>Marca esta opción solo tras comprobar la licencia o autorización de la copia exacta, su uso comercial en Colombia y los componentes de terceros. Se exigen licencia, URL HTTPS de evidencia y un fundamento específico escrito. Si falta algo, guarda la ficha sin activar la reproducción pública.</small>
 <input placeholder="Temporada (si aplica)" type="number" min="1" value={form.season_number} onChange={e=>setForm({...form,season_number:e.target.value})}/>
 <input placeholder="Episodio (si aplica)" type="number" min="1" value={form.episode_number} onChange={e=>setForm({...form,episode_number:e.target.value})}/>
 <input placeholder="N.º de temporadas" type="number" min="1" value={form.season_count} onChange={e=>setForm({...form,season_count:e.target.value})}/>
 <input placeholder="N.º de episodios" type="number" min="1" value={form.episode_count} onChange={e=>setForm({...form,episode_count:e.target.value})}/>
 <input placeholder="N.º de capítulos (manga / audiolibro)" type="number" min="1" value={form.chapter_count} onChange={e=>setForm({...form,chapter_count:e.target.value})}/>
 <input placeholder="Productor / titular" value={form.creator} onChange={e=>setForm({...form,creator:e.target.value})}/><input placeholder="Licencia / autorización" value={form.license} onChange={e=>setForm({...form,license:e.target.value})}/><input placeholder="Créditos y atribución" value={form.credit} onChange={e=>setForm({...form,credit:e.target.value})}/><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="soon">En preparación</option><option value="available">Disponible</option></select><label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={form.published} onChange={e=>setForm({...form,published:e.target.checked})}/> Publicar en catálogo</label><label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={form.requires_premium} onChange={e=>setForm({...form,requires_premium:e.target.checked})}/> Exclusivo NOIR PREMIUM (suscripción vigente)</label><textarea placeholder="Sinopsis" value={form.synopsis} onChange={e=>setForm({...form,synopsis:e.target.value})} style={{gridColumn:"1 / -1",minHeight:90}}/>
 <h3 style={{gridColumn:"1 / -1",color:"#c7a675",margin:"12px 0 0"}}>IDIOMAS Y PISTAS (solo fuentes verificadas)</h3>
 <input placeholder="Idiomas de audio: es-419, es-MX, en" value={form.audio_languages_text} onChange={e=>setForm({...form,audio_languages_text:e.target.value})}/>
 <label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={form.has_latin_spanish} onChange={e=>setForm({...form,has_latin_spanish:e.target.checked})}/> Audio latino comprobado (requiere pista regional verificada)</label>
 <textarea placeholder={'Pistas de audio JSON: [{"label":"Español latino","language":"es-419","url":"https://...","verified":true}]'} value={form.audio_tracks_json} onChange={e=>setForm({...form,audio_tracks_json:e.target.value})} style={{gridColumn:"1 / -1",minHeight:90}}/>
 <textarea placeholder={'Subtítulos completos verificados: [{"label":"Español completo","language":"es","src":"/api/subtitles/id-interno","verified":true,"isDefault":true}]'} value={form.subtitle_tracks_json} onChange={e=>setForm({...form,subtitle_tracks_json:e.target.value})} style={{gridColumn:"1 / -1",minHeight:90}}/>
 <button className="btn" disabled={busy}>GUARDAR CONTENIDO</button></form></section>
 <section style={{marginTop:28}}><h2>Catálogo ({catalogTotal.toLocaleString("es-CO")})</h2><p style={{opacity:.7}}>Mostrando {movies.length} registros · Página {catalogPage} de {Math.max(1,Math.ceil(catalogTotal/PAGE_SIZE))}</p>{movies.map(m=><div key={m.id} style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",padding:"12px 0",borderBottom:"1px solid #39332a"}}><div><strong>{m.title}</strong><p>{m.content_type} · {m.genre} · {m.release_year} · {m.status} · {m.published?"Publicado":"Oculto"} · {m.requires_premium?"NOIR PREMIUM":"Acceso público"}</p>{(() => {const review=getAdminLanguageReviewBadge(m.has_latin_spanish,m.content_metadata);return review?<small data-language-review={review.state} style={{display:"block",marginTop:4,color:review.state==="verified"?"#7fc69b":"#e2b96f"}}>{review.label}</small>:null})()}</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn" type="button" disabled={premiumUpdatingId!==null||(!m.requires_premium&&!canMarkPremium(m))} title={!m.requires_premium&&!canMarkPremium(m)?"Requiere publicación, disponibilidad, fuente multimedia segura, evidencia completa de derechos y ninguna revisión pendiente.":undefined} onClick={()=>togglePremium(m)}>{premiumUpdatingId===m.id?"ACTUALIZANDO…":m.requires_premium?"RETIRAR PREMIUM":canMarkPremium(m)?"MARCAR PREMIUM":"PREMIUM BLOQUEADO"}</button><button className="btn" type="button" onClick={()=>remove(m.id)}>ELIMINAR</button></div></div>)}<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:18}}><button className="btn" type="button" disabled={catalogPage<=1} onClick={()=>setCatalogPage((page)=>Math.max(1,page-1))}>← ANTERIORES</button><span>{catalogPage} / {Math.max(1,Math.ceil(catalogTotal/PAGE_SIZE))}</span><button className="btn" type="button" disabled={catalogPage>=Math.ceil(catalogTotal/PAGE_SIZE)} onClick={()=>setCatalogPage((page)=>page+1)}>SIGUIENTES →</button></div></section>
 </>}</main>
}
