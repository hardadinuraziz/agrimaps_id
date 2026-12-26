import Link from 'next/link';

export const metadata = {
  title: 'Download aplikasi mobile | AgriMap AI',
};

export default function DownloadPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Download AgriMap AI Mobile</h1>
      <p className="mt-2 text-gray-600">Pilih platform untuk mengunduh aplikasi.</p>
      <h2 className="mt-10 text-xl font-semibold">Mobile</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <a
          href="/downloads/agrimap-ai-android.apk"
          className="rounded-lg border p-6 text-center hover:bg-gray-50"
        >
          <div className="text-lg font-semibold">Android</div>
          <div className="text-sm text-gray-500">APK</div>
        </a>
        <a
          href="https://apps.apple.com/app/agrimap-ai"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border p-6 text-center hover:bg-gray-50"
        >
          <div className="text-lg font-semibold">iOS</div>
          <div className="text-sm text-gray-500">App Store</div>
        </a>
      </div>

      <h2 className="mt-10 text-xl font-semibold">Desktop</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <a
          href="/downloads/agrimap-ai-windows.exe"
          className="rounded-lg border p-6 text-center hover:bg-gray-50"
        >
          <div className="text-lg font-semibold">Windows</div>
          <div className="text-sm text-gray-500">Installer (.exe)</div>
        </a>
        <a
          href="/downloads/agrimap-ai-macos.dmg"
          className="rounded-lg border p-6 text-center hover:bg-gray-50"
        >
          <div className="text-lg font-semibold">macOS</div>
          <div className="text-sm text-gray-500">Disk Image (.dmg)</div>
        </a>
      </div>
      <div className="mt-8">
        <Link href="/" className="text-blue-600 underline">
          Kembali
        </Link>
      </div>
    </main>
  );
}
