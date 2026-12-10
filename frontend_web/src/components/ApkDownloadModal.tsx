import React, { useState } from 'react';
import { Smartphone, Download, X, Terminal, CheckCircle2, ExternalLink } from 'lucide-react';

export async function handleApkDownload(onPendingPackage: () => void): Promise<void> {
  const configuredUrl = (import.meta.env.VITE_APK_DOWNLOAD_URL || '').trim();
  if (configuredUrl && /^https?:\/\//i.test(configuredUrl)) {
    const link = document.createElement('a');
    link.href = configuredUrl;
    link.download = 'GiveAndGo.apk';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  try {
    const staticCheck = await fetch('/GiveAndGo.apk', { method: 'HEAD' });
    const staticType = (staticCheck.headers.get('content-type') || '').toLowerCase();
    const staticSize = Number(staticCheck.headers.get('content-length') || '0');
    if (staticCheck.ok && !staticType.includes('text/html') && staticSize > 10240) {
      const link = document.createElement('a');
      link.href = '/GiveAndGo.apk';
      link.download = 'GiveAndGo.apk';
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
  } catch {
    // Continuar con verificación del endpoint backend
  }

  try {
    const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
    const apiCheck = await fetch(`${apiBase}/download/apk`, { method: 'GET' });
    const apiType = (apiCheck.headers.get('content-type') || '').toLowerCase();
    if (apiCheck.ok && !apiType.includes('application/json') && !apiType.includes('text/html')) {
      const blob = await apiCheck.blob();
      if (blob.size > 10240) {
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = 'GiveAndGo.apk';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(blobUrl);
        return;
      }
    }
  } catch {
    // Mostrar guía de empaquetado EAS
  }

  onPendingPackage();
}

interface ApkDownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const command = 'cd frontend_mobile && npm install && npx eas build -p android --profile preview';

  const copyCommand = () => {
    navigator.clipboard?.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-neutral-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apk-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-neutral-100 space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 p-2 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-red-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h3 id="apk-modal-title" className="text-lg font-black text-neutral-950">
              Give&amp;Go Mobile para Android (.apk)
            </h3>
            <p className="text-xs text-neutral-600 font-medium">
              Empaquetador Expo EAS listo para generar y enlazar el instalador
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
          La aplicación móvil ya está configurada con ícono oficial, permisos de ubicación y conexión directa a la API de Netlify. Para habilitar la descarga automática del <strong>.apk</strong> en este botón:
        </p>

        <div className="bg-neutral-950 text-neutral-100 rounded-2xl p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Terminal className="w-3.5 h-3.5 text-red-400" />
              Paso 1: Compilar el APK con Expo EAS
            </span>
            <button
              type="button"
              onClick={copyCommand}
              className="text-[11px] font-bold text-red-300 hover:text-white cursor-pointer"
            >
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <code className="block font-mono text-[11px] text-emerald-300 break-all">
            {command}
          </code>
        </div>

        <ul className="space-y-2 text-xs text-neutral-700">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Opción A (Directa):</strong> Copia el archivo descargado a{' '}
              <code className="bg-neutral-100 px-1.5 py-0.5 rounded">frontend_web/public/GiveAndGo.apk</code> y vuelve a publicar en Netlify.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Opción B (Enlace externo):</strong> Pega el link del APK generado en Expo EAS o GitHub Releases dentro de la variable{' '}
              <code className="bg-neutral-100 px-1.5 py-0.5 rounded">VITE_APK_DOWNLOAD_URL</code> en Netlify.
            </span>
          </li>
        </ul>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <a
            href="https://expo.dev/go"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-200 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Abrir Expo Go</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-xs font-bold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Entendido</span>
          </button>
        </div>
      </div>
    </div>
  );
};
