import { PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// Loaded via glob so the page still works before the video file exists.
const videoAssets = import.meta.glob<{ url: string }>('@/assets/videos/puts_and_calls_tutorial.mp4.asset.json', { eager: true, import: 'default' });
const tutorialUrl = Object.values(videoAssets)[0]?.url;

// Optional "how puts & calls work" video, opened from a button on the Options page.
const OptionsTutorial = () => !tutorialUrl ? null : (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="outline" className="gap-2">
        <PlayCircle className="h-4 w-4 text-primary" />
        Watch: How puts & calls work
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-3xl w-[95vw] p-4">
      <DialogHeader>
        <DialogTitle>How puts & calls work</DialogTitle>
      </DialogHeader>
      <video src={tutorialUrl} controls playsInline className="w-full rounded-lg" />
    </DialogContent>
  </Dialog>
);

export default OptionsTutorial;
