import { LanguageFlag } from "@/components/ui/language-flag"
import { Language } from "@/types/server"

interface ServerLanguagesProps {  
  languages: Language[]
  className?: string
}

const ServerLanguages = ({ languages, className }: ServerLanguagesProps) => {
  if (languages.length === 0) return null;

  const displayedFlags = languages.slice(0, 3);
  const remainingCount = languages.length - 3;

  return (
    <div className={className}>
      <div className="relative group/languages inline-block">
        <div className="flex flex-row items-center cursor-pointer">
          <div className="flex gap-0.5">
            {displayedFlags.map((language) => (
              <span 
                key={language.id} 
                className="flex hover:-translate-y-0.5 hover:drop-shadow-xs transition-all duration-200 ease-in-out"
              >
                <LanguageFlag code={language.code} label={language.name} className="h-3 w-[1.125rem]" />
              </span>
            ))}
          </div>
          {remainingCount > 0 && (
            <span className="text-sm text-muted-foreground ml-1.5 font-medium">
              +{remainingCount}
            </span>
          )}
        </div>

        <div className="absolute left-0 bottom-full mb-2 opacity-0 invisible group-hover/languages:opacity-100 group-hover/languages:visible transition-all duration-200 ease-in-out z-30">
          <div className="bg-popover text-popover-foreground rounded-lg shadow-lg p-2 border border-border">
            <div className="flex flex-col gap-2">
              {languages.map((language) => (
                <div
                  key={language.id}
                  className="flex items-center gap-3 hover:bg-secondary px-3 py-1.5 rounded transition-colors"
                >
                  <LanguageFlag code={language.code} />
                  <span className="text-sm whitespace-nowrap">
                    {language.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ServerLanguages

