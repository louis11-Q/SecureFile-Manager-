import React from 'react';
import { 
  FileText, 
  FileImage, 
  FileCode, 
  FileAudio, 
  FileVideo, 
  FileArchive, 
  FileSpreadsheet, 
  File as FileDefault,
  FileType,
  Box
} from 'lucide-react';
import { cn } from '../lib/utils';

interface FileIconProps {
  type: string;
  className?: string;
}

export default function FileIcon({ type, className }: FileIconProps) {
  const iconProps = { className: cn("w-full h-full", className) };

  if (type.startsWith('image/')) return <FileImage {...iconProps} />;
  if (type.startsWith('video/')) return <FileVideo {...iconProps} />;
  if (type.startsWith('audio/')) return <FileAudio {...iconProps} />;
  
  if (type === 'application/pdf') return <FileText {...iconProps} className={cn(iconProps.className, "text-red-500")} />;
  
  if (type.includes('spreadsheet') || type.includes('excel') || type.includes('csv')) 
    return <FileSpreadsheet {...iconProps} className={cn(iconProps.className, "text-emerald-600")} />;
    
  if (type.includes('presentation') || type.includes('powerpoint')) 
    return <FileType {...iconProps} className={cn(iconProps.className, "text-orange-500")} />;
    
  if (type.includes('word') || type.includes('officedocument.wordprocessingml')) 
    return <FileText {...iconProps} className={cn(iconProps.className, "text-blue-600")} />;

  if (type.includes('zip') || type.includes('rar') || type.includes('archive')) 
    return <FileArchive {...iconProps} className={cn(iconProps.className, "text-amber-600")} />;

  if (type.includes('javascript') || type.includes('typescript') || type.includes('json') || type.includes('html') || type.includes('css')) 
    return <FileCode {...iconProps} className={cn(iconProps.className, "text-purple-600")} />;

  if (type.includes('dwg') || type.includes('dxf') || type.includes('step') || type.includes('stl') || type.includes('obj'))
    return <Box {...iconProps} className={cn(iconProps.className, "text-indigo-600")} />;

  if (type.startsWith('text/')) return <FileText {...iconProps} />;

  return <FileDefault {...iconProps} />;
}
