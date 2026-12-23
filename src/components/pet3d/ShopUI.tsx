import React, { useState } from 'react';
import { Check, Eye, PawPrint, ShoppingBag, Sparkles, X } from 'lucide-react';
import type {
  EquippedItemsMap,
  ItemRarity,
  PetType,
  ShopCategory,
  ShopItem,
} from '../../types';
import { SHOP_ITEMS } from '../../utils/storage';
import { playSound } from '../../utils/sound';

type FilterTab = 'all' | ShopCategory | 'pet';

interface ShopUIProps {
  coins: number;
  petType: PetType;
  ownedItems: string[];
  equippedItems: EquippedItemsMap;
  previewItem: ShopItem | null;
  onTryItem: (item: ShopItem | null) => void;
  onConfirmBuy: (item: ShopItem) => void;
  onToggleEquip: (item: ShopItem) => void;
  onSelectPetType: (petType: PetType, defaultName: string) => void;
  onClose: () => void;
}

const CATEGORY_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'head_face', label: 'Mũ & Kính' },
  { id: 'neck', label: 'Vòng cổ' },
  { id: 'outfit_back', label: 'Trang phục' },
];

const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
};

const SOCKET_LABELS: Record<ShopItem['socket'], string> = {
  socketHeadTop: 'Đầu',
  socketFace: 'Mặt',
  socketNeck: 'Cổ',
  socketBack: 'Lưng',
};

const PET_OPTIONS: { id: PetType; label: string; emoji: string; desc: string }[] = [
  { id: 'mochi', label: 'Mèo Mochi', emoji: '🐱', desc: 'Kem sữa mềm mịn, tai hồng núng nính' },
  { id: 'corgi', label: 'Cún Corgi', emoji: '🐶', desc: 'Cam mật năng động, tai lớn đáng yêu' },
  { id: 'bunny', label: 'Thỏ Bông', emoji: '🐰', desc: 'Hồng sakura ngọt ngào, tai dài mềm mại' },
];

export const ShopUI: React.FC<ShopUIProps> = ({
  coins,
  petType,
  ownedItems,
  equippedItems,
  previewItem,
  onTryItem,
  onConfirmBuy,
  onToggleEquip,
  onSelectPetType,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const filteredItems =
    activeTab === 'all' || activeTab === 'pet'
      ? SHOP_ITEMS
      : SHOP_ITEMS.filter((item) => item.category === activeTab);

  const equippedCount = Object.values(equippedItems).filter(Boolean).length;

  const handleCardClick = (item: ShopItem) => {
    const isOwned = ownedItems.includes(item.id);
    if (isOwned) {
      if (previewItem?.socket === item.socket) {
        onTryItem(null);
      }
      onToggleEquip(item);
    } else {
      playSound('pop');
      // Toggle live 3D Try-on preview
      if (previewItem?.id === item.id) {
        onTryItem(null);
      } else {
        onTryItem(item);
      }
    }
  };

  return (
    <div className="shop3d-drawer" role="region" aria-label="Cửa hàng phụ kiện & Tủ đồ 3D">
      {/* Header */}
      <div className="shop3d-header">
        <div>
          <div className="shop3d-title-row">
            <ShoppingBag size={18} className="shop3d-title-icon" />
            <h3 className="shop3d-title">Cửa Hàng & Tủ Đồ 3D</h3>
          </div>
          <p className="shop3d-sub">
            Nhấn vào đồ chưa mua để <strong>thử trực tiếp</strong> lên Pet • Đang mặc {equippedCount}/4 vị trí
          </p>
        </div>

        <div className="shop3d-header-right">
          <span className="coin-badge">🪙 {coins} xu</span>
          <button
            type="button"
            className={`shop3d-pet-switch-btn ${activeTab === 'pet' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setActiveTab((prev) => (prev === 'pet' ? 'all' : 'pet'));
            }}
            title="Đổi thú cưng 3D"
          >
            <PawPrint size={14} />
            <span>Đổi Pet</span>
          </button>
          <button
            type="button"
            className="wardrobe-close-btn"
            onClick={() => {
              onTryItem(null);
              onClose();
            }}
            aria-label="Đóng cửa hàng"
            title="Đóng cửa hàng"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="shop3d-tabs" role="tablist" aria-label="Danh mục phụ kiện">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`shop3d-tab ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setActiveTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Live Try-on Confirmation Bar */}
      {previewItem && (
        <div className="shop3d-tryon-bar">
          <div className="shop3d-tryon-info">
            <span className="shop3d-tryon-emoji">{previewItem.emoji}</span>
            <div>
              <div className="shop3d-tryon-name">
                <Sparkles size={13} /> Đang thử: <strong>{previewItem.name}</strong>
              </div>
              <div className="shop3d-tryon-meta">
                Giá: <strong>🪙 {previewItem.price} xu</strong>
                {coins < previewItem.price && (
                  <span className="shop3d-shortfall">
                    {' '}• Thiếu {previewItem.price - coins} xu
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="shop3d-tryon-actions">
            <button
              type="button"
              className="shop3d-confirm-btn"
              onClick={() => onConfirmBuy(previewItem)}
            >
              <Check size={14} />
              Xác nhận mua
            </button>
            <button
              type="button"
              className="shop3d-cancel-btn"
              onClick={() => {
                playSound('pop');
                onTryItem(null);
              }}
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Body: Either Pet Species Switcher or 3D Accessories Grid */}
      {activeTab === 'pet' ? (
        <div className="pet-switcher-modal shop3d-pet-grid">
          {PET_OPTIONS.map((opt) => {
            const active = petType === opt.id;
            return (
              <button
                type="button"
                key={opt.id}
                className={`pet-choice ${active ? 'active' : ''}`}
                onClick={() => {
                  playSound('pop');
                  onSelectPetType(opt.id, `Bé ${opt.label.split(' ')[1]}`);
                }}
              >
                <span className="pet-choice-emoji">{opt.emoji}</span>
                <span className="pet-choice-name">{opt.label}</span>
                <span className="pet-choice-desc">{opt.desc}</span>
                {active && (
                  <span className="pet-choice-tag">
                    <Check size={12} /> Đang chọn
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="shop3d-grid">
          {filteredItems.map((item) => {
            const isOwned = ownedItems.includes(item.id);
            const isEquipped = equippedItems[item.socket] === item.id;
            const isTrying = previewItem?.id === item.id;

            return (
              <div
                key={item.id}
                className={`shop3d-card ${isEquipped ? 'is-equipped' : ''} ${
                  isTrying ? 'is-trying' : ''
                }`}
                onClick={() => handleCardClick(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick(item);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <div className="shop3d-card-top">
                  <span className={`rarity-badge rarity-${item.rarity}`}>
                    {RARITY_LABELS[item.rarity]}
                  </span>
                  <span className="socket-tag">{SOCKET_LABELS[item.socket]}</span>
                </div>

                <div className="shop3d-card-visual">
                  <span
                    className="shop3d-emoji-halo"
                    style={{
                      background: item.accentColor
                        ? `${item.accentColor}22`
                        : 'rgba(139, 123, 255, 0.14)',
                    }}
                  >
                    {item.emoji}
                  </span>
                </div>

                <div className="shop3d-card-body">
                  <h4 className="shop3d-item-name">{item.name}</h4>
                  <p className="shop3d-item-desc">{item.description}</p>
                </div>

                <div className="shop3d-card-footer">
                  <span className="shop3d-price-tag">
                    {isOwned ? 'Đã sở hữu' : `🪙 ${item.price} xu`}
                  </span>

                  {isEquipped ? (
                    <span className="shop3d-status-btn status-equipped">
                      <Check size={13} /> Đang mặc
                    </span>
                  ) : isOwned ? (
                    <span className="shop3d-status-btn status-equip">Mặc</span>
                  ) : isTrying ? (
                    <span className="shop3d-status-btn status-trying">
                      <Eye size={13} /> Đang thử
                    </span>
                  ) : (
                    <span className="shop3d-status-btn status-buy">Mua / Thử</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
