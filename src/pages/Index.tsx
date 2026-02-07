
import ChatUI from "@/components/ChatUI";
import { ThemeToggle } from "@/components/ThemeToggle";
import LanguageSelector from "@/components/LanguageSelector";
import { useLanguageStore } from "@/store/languageStore";
import { getTranslation } from "@/utils/translations";
import { Button } from "@/components/ui/button";
import { Volume2, ImageIcon, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";

const Index = () => {
  const { currentLanguage } = useLanguageStore();
  const isMobile = useIsMobile();
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 p-2 md:p-4">
      <div className="w-full max-w-4xl">
        <div className="flex items-center justify-between mb-4 md:mb-8">
          <div className="flex items-center gap-1 md:gap-2">
            <div className="h-8 w-8 md:h-10 md:w-10 bg-gradient-to-br from-primary to-blue-400 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs md:text-lg">M</span>
            </div>
            <h1 className="text-lg md:text-3xl font-bold text-primary">MahmudGPT</h1>
          </div>
          <div className="flex items-center gap-1 md:gap-2">
            <Link to="/voice-tools">
              <Button variant="outline" size={isMobile ? "sm" : "default"} className="flex items-center gap-1 md:gap-2 text-xs md:text-sm">
                <Settings className="h-3 w-3 md:h-4 md:w-4" />
                {isMobile ? "" : "Tools"}
              </Button>
            </Link>
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </div>
        <ChatUI />
        <p className="text-center text-xs text-muted-foreground mt-4">
          {getTranslation('powered_by', currentLanguage)} © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
};

export default Index;
