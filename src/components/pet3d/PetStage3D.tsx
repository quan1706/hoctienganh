import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { EquippedItemsMap, PetMood, PetType } from '../../types';
import { PetController, type PetInteractionZone } from './PetController';

export interface PetStage3DHandle {
  triggerFeed: () => void;
  resetCamera: () => void;
  triggerWelcome: () => void;
}

interface PetStage3DProps {
  petType: PetType;
  mood: PetMood;
  equippedItems: EquippedItemsMap;
  floatingText: string | null;
  tryingItemName?: string | null;
  onInteract?: (zone: PetInteractionZone) => void;
}

export const PetStage3D = React.forwardRef<PetStage3DHandle, PetStage3DProps>(
  ({ petType, mood, equippedItems, floatingText, tryingItemName, onInteract }, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<PetController | null>(null);
    const onInteractRef = useRef(onInteract);
    const [isCameraMoved, setIsCameraMoved] = useState(false);
    const [hintFaded, setHintFaded] = useState(false);

    useEffect(() => {
      onInteractRef.current = onInteract;
    }, [onInteract]);

    useEffect(() => {
      const timer = window.setTimeout(() => {
        setHintFaded(true);
      }, 5500);
      return () => window.clearTimeout(timer);
    }, []);

    useImperativeHandle(ref, () => ({
      triggerFeed: () => controllerRef.current?.triggerFeedCelebration(),
      resetCamera: () => controllerRef.current?.resetCameraView(),
      triggerWelcome: () => controllerRef.current?.triggerWelcomeEntrance(),
    }));

    // Mount WebGL controller once
    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;

      const ctrl = new PetController(
        el,
        petType,
        mood,
        equippedItems,
        (zone) => {
          setHintFaded(true);
          onInteractRef.current?.(zone);
        },
        (moved) => {
          setIsCameraMoved(moved);
          if (moved) setHintFaded(true);
        }
      );
      controllerRef.current = ctrl;

      return () => {
        ctrl.dispose();
        controllerRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync species changes
    useEffect(() => {
      controllerRef.current?.setPetType(petType, equippedItems);
    }, [petType, equippedItems]);

    // Sync mood changes
    useEffect(() => {
      controllerRef.current?.setMood(mood);
    }, [mood]);

    // Sync equipped / preview items
    useEffect(() => {
      controllerRef.current?.setEquippedItems(equippedItems);
    }, [equippedItems]);

    return (
      <div className="pet-stage-3d-wrap">
        {/* Clean sunlit studio backdrop so the 3D pet carries the richness */}
        <div className="pet-stage-3d-backdrop" aria-hidden="true" />

        {/* WebGL Mount Container */}
        <div ref={mountRef} className="pet-stage-3d-canvas" />

        {/* Speech Bubble */}
        {floatingText && <div className="speech-bubble">{floatingText}</div>}

        {/* Live Try-on Badge on top-left of Stage */}
        {tryingItemName && (
          <div className="stage-tryon-pill">
            Đang thử: <strong>{tryingItemName}</strong>
          </div>
        )}

        {/* Reset Camera View Button — visible only after rotating/zooming */}
        <button
          type="button"
          className={`stage-reset-cam-btn ${isCameraMoved ? 'is-visible' : 'is-hidden'}`}
          onClick={() => controllerRef.current?.resetCameraView()}
          title="Đặt lại góc nhìn chính diện"
          aria-label="Đặt lại góc nhìn chính diện"
          tabIndex={isCameraMoved ? 0 : -1}
          aria-hidden={!isCameraMoved}
        >
          <RotateCcw size={14} strokeWidth={1.6} />
          <span>Reset góc nhìn</span>
        </button>

        {/* Bottom Interactive Hint */}
        <div className={`stage-3d-hint ${hintFaded ? 'is-faded' : ''}`}>
          <span>Kéo xoay 360° · Chạm đầu hoặc thân để tương tác</span>
        </div>
      </div>
    );
  }
);

PetStage3D.displayName = 'PetStage3D';
