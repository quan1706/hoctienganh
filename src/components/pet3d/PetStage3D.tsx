import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import type { EquippedItemsMap, PetMood, PetType } from '../../types';
import { PetController, type PetInteractionZone } from './PetController';

export interface PetStage3DHandle {
  triggerFeed: () => void;
  resetCamera: () => void;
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

    useEffect(() => {
      onInteractRef.current = onInteract;
    }, [onInteract]);

    useImperativeHandle(ref, () => ({
      triggerFeed: () => controllerRef.current?.triggerFeedCelebration(),
      resetCamera: () => controllerRef.current?.resetCameraView(),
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
        (zone) => onInteractRef.current?.(zone)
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
        {/* Soft pastel ambient backdrop behind transparent WebGL canvas */}
        <div className="pet-stage-3d-backdrop" aria-hidden="true">
          <span className="stage-cloud stage-cloud--1" />
          <span className="stage-cloud stage-cloud--2" />
          <span className="stage-sparkle stage-sparkle--1">✦</span>
          <span className="stage-sparkle stage-sparkle--2">✦</span>
        </div>

        {/* WebGL Mount Container */}
        <div ref={mountRef} className="pet-stage-3d-canvas" />

        {/* Speech Bubble */}
        {floatingText && <div className="speech-bubble">{floatingText}</div>}

        {/* Live Try-on Badge on top-left of Stage */}
        {tryingItemName && (
          <div className="stage-tryon-pill">
            ✨ Đang thử: <strong>{tryingItemName}</strong>
          </div>
        )}

        {/* Reset Camera View Button */}
        <button
          type="button"
          className="stage-reset-cam-btn"
          onClick={() => controllerRef.current?.resetCameraView()}
          title="Đặt lại góc nhìn chính diện"
          aria-label="Đặt lại góc nhìn chính diện"
        >
          <RotateCcw size={14} />
          <span>Reset góc nhìn</span>
        </button>

        {/* Bottom Interactive Hint */}
        <div className="stage-3d-hint">
          <span>🤚 Xoa đầu • 👉 Chọc thân • 🔄 Kéo xoay 360°</span>
        </div>
      </div>
    );
  }
);

PetStage3D.displayName = 'PetStage3D';
