import { Github, Linkedin, Mail, X } from "lucide-react";

export function MeetDevsModal({ onClose }: { onClose: () => void }) {
  const devs = [
    {
      name: "Manas Nair",
      avatar: "https://github.com/Manasnair006.png",
      github: "https://github.com/Manasnair006",
      linkedin: "https://linkedin.com/in/manas-nair-abc/",
      email: "mailto:manassureshnair@gmail.com",
    },
    {
      name: "Kushagra Verma",
      avatar: "https://github.com/kushagra2416.png",
      github: "https://github.com/kushagra2416",
      linkedin: "https://linkedin.com/in/kushagra-verma-18b1aa349/",
      email: "mailto:kushagraverma435@gmail.com",
    },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-bg/80 backdrop-blur-sm animate-[fade-in_0.2s_ease-out]">
      <div className="w-full max-w-2xl border-[3px] border-border bg-bg-raised p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted hover:text-cream transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-cream text-[18px] mb-6 tracking-wider font-bold text-center uppercase">Meet the Devs</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {devs.map((dev) => (
            <div key={dev.name} className="border-[2px] border-border bg-bg-card p-5 flex flex-col items-center">
              <img src={dev.avatar} alt={dev.name} className="w-24 h-24 rounded-full border-4 border-border mb-4" />
              <h3 className="text-cream text-[16px] font-bold mb-4">{dev.name}</h3>

              <div className="flex flex-col gap-3 w-full">
                <a href={dev.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-muted hover:text-[#fbbf24] transition-colors border border-border/40 p-2 bg-bg-raised/50">
                  <Github className="w-4 h-4" />
                  <span className="text-[12px]">GitHub Profile</span>
                </a>
                <a href={dev.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-muted hover:text-[#fbbf24] transition-colors border border-border/40 p-2 bg-bg-raised/50">
                  <Linkedin className="w-4 h-4" />
                  <span className="text-[12px]">LinkedIn Profile</span>
                </a>
                <a href={dev.email} className="flex items-center gap-3 text-muted hover:text-[#fbbf24] transition-colors border border-border/40 p-2 bg-bg-raised/50">
                  <Mail className="w-4 h-4" />
                  <span className="text-[12px]">Send Email</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
