export default function FooterContact() {
  return (
    <footer className="px-4 py-3 text-xs text-slate-600 border-t">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 leading-tight">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium">Coordinator:</span>
          <span className="whitespace-nowrap">Jacinta Ewuzie</span>
          <a href="mailto:jacintaewuzie@gmail.com" className="underline hover:text-slate-800 whitespace-nowrap">
            jacintaewuzie@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}

