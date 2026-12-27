'use client';
import { useEffect, useRef } from 'react';
import { plays, type Move } from '@/lib/film';
import { isStill } from '@/lib/scene';

/** The moving part of a picture (see components/stage.tsx). */
export default function Film({ move, play }: { move: Move; play: keyof typeof plays }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (canvas.current && !isStill()) return plays[play](canvas.current, move); }, [move, play]);
  return <canvas ref={canvas} aria-hidden="true" />;
}
