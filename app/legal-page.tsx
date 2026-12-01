import Link from "next/link";

type LegalPageKind = "privacidad" | "terminos" | "contacto" | "aviso-legal";

const pages: Record<LegalPageKind, {
  eyebrow: string;
  title: string;
  intro: string;
  sections: { title: string; paragraphs?: string[]; bullets?: string[] }[];
}> = {
  privacidad: {
    eyebrow: "PRIVACIDAD · INFORMACIÓN PREVIA",
    title: "Tu privacidad importa.",
    intro: "Esta página es una explicación provisional de la situación del proyecto. No es todavía una política de tratamiento de datos definitiva ni sustituye la información legal que debe publicarse antes de abrir el servicio comercial.",
    sections: [
      {
        title: "Quién responde por los datos",
        paragraphs: [
          "La identidad legal del responsable del tratamiento —nombre o razón social, identificación tributaria y domicilio— todavía no está publicada. Este dato debe completarse y verificarse antes del lanzamiento comercial.",
        ],
      },
      {
        title: "Qué información puede intervenir en la plataforma",
        paragraphs: [
          "Las funciones implementadas contemplan datos de cuenta y autenticación, información básica del perfil, elementos guardados por el usuario, progreso de reproducción y estado de suscripciones. El catálogo puede consultar fuentes y proveedores externos.",
          "La presencia de una función en el código no significa que todos los datos se recojan en cada visita. La política definitiva deberá describir con precisión las categorías, finalidades, bases de tratamiento, conservación, encargados y mecanismos para ejercer derechos.",
        ],
      },
      {
        title: "Proveedores tecnológicos",
        paragraphs: [
          "La versión pública comprobada está alojada en Vercel y utiliza Supabase para servicios de base de datos y autenticación. Stripe permanece configurado en modo de prueba; el Checkout está bloqueado y no se están aceptando pagos reales.",
          "Al abrir un enlace externo, el navegador puede comunicarse directamente con el proveedor correspondiente y quedar sujeto a sus propias políticas.",
        ],
      },
      {
        title: "Información pendiente antes del lanzamiento",
        bullets: [
          "Identidad y datos de contacto del responsable del tratamiento.",
          "Finalidades y bases jurídicas de cada tratamiento.",
          "Plazos de conservación y reglas de eliminación.",
          "Destinatarios, transferencias internacionales y acuerdos con encargados.",
          "Canal y procedimiento para solicitudes de acceso, actualización, rectificación, supresión y demás derechos aplicables.",
          "Información de cookies, analítica y tecnologías equivalentes, si se utilizan.",
        ],
      },
    ],
  },
  terminos: {
    eyebrow: "TÉRMINOS · ESTADO DEL SERVICIO",
    title: "Condiciones de uso.",
    intro: "NOIR VAULT se encuentra en preparación y evaluación técnica. Este texto describe límites operativos visibles; no constituye todavía un contrato de suscripción ni unas condiciones comerciales completas.",
    sections: [
      {
        title: "Estado de la membresía",
        paragraphs: [
          "NOIR PREMIUM no está a la venta actualmente. El sistema de Checkout permanece bloqueado porque todavía no hay contenido Premium con fuente y derechos comerciales verificados. Stripe está en modo de prueba y NOIR VAULT no acepta cobros reales.",
          "El precio mostrado en algunas pantallas es una referencia prevista, no una oferta activa ni una autorización para efectuar un cargo.",
        ],
      },
      {
        title: "Catálogo y disponibilidad",
        paragraphs: [
          "Las fichas del catálogo pueden mostrar medios integrados, enlaces a proveedores externos, contenido próximo o registros pendientes de fuente. La etiqueta de disponibilidad no garantiza disponibilidad permanente ni compatibilidad de todos los dispositivos.",
          "Los enlaces externos se abren bajo la responsabilidad y las condiciones del proveedor correspondiente. NOIR VAULT no debe presentarlos como contenido propio ni como una licencia de distribución cuando esa licencia no esté acreditada.",
        ],
      },
      {
        title: "Uso responsable",
        bullets: [
          "Utiliza cada obra de acuerdo con las condiciones de su titular o proveedor.",
          "No copies, redistribuyas, descargues ni retransmitas materiales salvo que el titular lo permita expresamente.",
          "No intentes eludir controles de acceso, seguridad o restricciones técnicas.",
          "Respeta los avisos de edad y contenido que acompañan a las fichas.",
        ],
      },
      {
        title: "Condiciones aún necesarias",
        paragraphs: [
          "Antes de ofrecer membresías deberán publicarse condiciones completas de contratación, precio final e impuestos aplicables, renovación, cancelación, reembolsos, soporte, reclamaciones, limitaciones del servicio y ley y jurisdicción aplicables. La identidad legal del operador y sus datos de contacto también están pendientes de publicación.",
        ],
      },
    ],
  },
  contacto: {
    eyebrow: "CONTACTO · ESTADO ACTUAL",
    title: "Estamos preparando nuestros canales.",
    intro: "El canal oficial de atención de NOIR VAULT todavía no está publicado. No mostraremos una dirección de correo, teléfono o domicilio inventados.",
    sections: [
      {
        title: "Antes de abrir el soporte",
        paragraphs: [
          "Falta confirmar la identidad legal del operador y habilitar una dirección de contacto controlada por el proyecto. Por eso esta página no incluye todavía un formulario: no sería responsable recibir datos personales sin tener definido quién los atiende y cómo se protegen.",
        ],
      },
      {
        title: "Cuentas y pagos",
        paragraphs: [
          "El registro y el inicio de sesión están disponibles en la versión pública, pero esta página no es un canal de recuperación de cuenta. NOIR PREMIUM no está a la venta y el Checkout permanece bloqueado; no envíes datos de tarjeta ni contraseñas por mensajes o enlaces externos.",
        ],
      },
      {
        title: "Qué se publicará aquí",
        bullets: [
          "Correo oficial de soporte y responsable de su atención.",
          "Canal para solicitudes sobre privacidad y datos personales.",
          "Datos del operador y domicilio de notificación.",
          "Procedimiento y tiempos de atención de consultas y reclamaciones.",
        ],
      },
    ],
  },
  "aviso-legal": {
    eyebrow: "AVISO LEGAL · INFORMACIÓN DEL PROYECTO",
    title: "Información del operador.",
    intro: "NOIR VAULT es el nombre del proyecto y de su plataforma. La identidad jurídica del operador no está publicada todavía; no debe interpretarse el nombre del producto como una razón social o entidad constituida.",
    sections: [
      {
        title: "Datos de identificación pendientes",
        bullets: [
          "Nombre completo o razón social del titular.",
          "NIT o identificación tributaria que corresponda.",
          "Domicilio y dirección de notificaciones.",
          "Correo y medio de contacto oficial.",
          "Datos de inscripción o registro mercantil, cuando sean aplicables.",
        ],
      },
      {
        title: "Contenido y propiedad intelectual",
        paragraphs: [
          "Las obras, imágenes, marcas, logotipos y enlaces de terceros pertenecen a sus respectivos titulares. La inclusión de una ficha en el catálogo no constituye por sí misma una licencia, cesión ni autorización de explotación comercial.",
          "La activación de reproducción integrada o de una membresía exige revisar y documentar los derechos, la fuente y las condiciones de uso del material correspondiente.",
        ],
      },
      {
        title: "Estado de publicación",
        paragraphs: [
          "La versión pública actual es una etapa técnica de preparación. La migración al alojamiento previsto para uso comercial, las páginas legales definitivas y la validación de los derechos del catálogo siguen pendientes. No se deben realizar pagos por una membresía hasta que la plataforma anuncie expresamente su disponibilidad.",
        ],
      },
    ],
  },
};

export function LegalPage({ kind }: { kind: LegalPageKind }) {
  const page = pages[kind];
  return (
    <main className="section" style={{ maxWidth: 980, margin: "0 auto", minHeight: "100vh" }}>
      <Link href="/">← NOIR VAULT</Link>
      <div style={{ marginTop: 42, padding: "clamp(22px,4vw,38px)", border: "1px solid #51432e", background: "linear-gradient(145deg,#171917,#0c0e0d)" }}>
        <small style={{ color: "#c7a675", letterSpacing: 2 }}>{page.eyebrow}</small>
        <h1 style={{ marginTop: 16 }}>{page.title}</h1>
        <p style={{ maxWidth: 760, fontSize: 14 }}>{page.intro}</p>
        <div role="status" aria-live="polite" style={{ marginTop: 24, padding: "15px 17px", border: "1px solid #927247", background: "#2a2115", color: "#e6cea9", fontSize: 12, lineHeight: 1.7 }}>
          INFORMACIÓN PROVISIONAL — Esta sección no es aún el documento legal definitivo. Los datos de identificación y contacto del operador deben completarse y verificarse antes de iniciar el servicio comercial.
        </div>
      </div>
      <div style={{ display: "grid", gap: 18, marginTop: 22 }}>
        {page.sections.map((section) => (
          <section key={section.title} style={{ padding: "22px clamp(18px,3vw,28px)", border: "1px solid #ffffff20", background: "#111312" }}>
            <h2 style={{ marginTop: 0, marginBottom: 12 }}>{section.title}</h2>
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets && (
              <ul style={{ color: "#aaa", fontSize: 12, lineHeight: 1.9, paddingLeft: 22 }}>
                {section.bullets.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}
      </div>
      <nav aria-label="Información del proyecto" style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 28, paddingTop: 18, borderTop: "1px solid #ffffff20", fontSize: 11 }}>
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/terminos">Términos</Link>
        <Link href="/aviso-legal">Aviso legal</Link>
        <Link href="/contacto">Contacto</Link>
      </nav>
      <p className="note" style={{ marginTop: 20 }}>NOIR VAULT · THE CINEMA CLUB</p>
    </main>
  );
}
