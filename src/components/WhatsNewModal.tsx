import React, { useEffect, useState } from 'react';
import { X, Sparkles, Gift, Copy, Check, ArrowRight, Pencil, Clock } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { copyTextToClipboard } from '../game/clipboard';
import { socialClient } from '../game/socialClient';
import type { WhatsNewGiftCodeEntry, WhatsNewPayload, WhatsNewSectionPayload } from '../game/types';

interface WhatsNewModalProps {
  onClose: () => void;
  onHideForOneHour?: () => void;
  onGoToCredits: () => void;
  onOpenAdminEditor?: () => void;
}

const BADGE_COLOR_CLASSES: Record<WhatsNewSectionPayload['badgeColor'], string> = {
  amber: 'bg-orange-500/20 border-orange-400/50 text-orange-300',
  rose: 'bg-rose-500/20 border-rose-400/50 text-rose-300',
  sky: 'bg-sky-500/20 border-sky-400/50 text-sky-300',
  emerald: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300',
};

const DEFAULT_WHATS_NEW: WhatsNewPayload = {
  version: 'UPDATE 13',
  subtitle: 'Rework Graviton • Thử Thách Tuần • Đột Phá Lv.10 • Thành Tựu Leo Tháp • Cân Bằng Burst & Boss',
  updatedAt: 0,
  sections: [
    {
      badge: 'REWORK TƯỚNG',
      badgeColor: 'emerald',
      title: 'Graviton — Làm Lại Toàn Bộ Bộ Chiêu',
      items: [
        'C1 (Điểm Kỳ Dị): tạo điểm kỳ dị trong lòng bàn tay, bóp méo màn hình cả hai bên, hút & choáng 0.5s rồi phát nổ đẩy lùi. Giữ tối đa 1s để tăng uy lực. Tầm hút/nổ rộng 70% bản đồ, càng xa sát thương càng giảm (100% ở gần → ~22% ở rìa).',
        'C2 (Cầu Trọng Lực): giữ vô thời hạn quả cầu trên đầu tự nhặt & phóng mảnh vỡ về phía địch gây sát thương nhỏ liên tục và choáng; sau ~3.5s sẽ chậm & yếu dần.',
        'C3 (Tiểu Hành Tinh): bắn luồng trọng lực lên trời kéo tiểu hành tinh khổng lồ rơi vào vòng tròn tím đang thu nhỏ tại vị trí địch, phá bệ đứng & tạo hố va chạm.',
      ],
    },
    {
      badge: 'CHẾ ĐỘ MỚI',
      badgeColor: 'amber',
      title: 'Thử Thách Tuần • Cải Tiến Hướng Dẫn • Chạy Mượt Mọi FPS',
      items: [
        'Thêm Thử Thách Tuần có Bảng Xếp Hạng: mỗi tuần 1 đề mới (cùng tướng, cùng bản đồ, cùng luật), ai hoàn thành nhanh nhất đứng đầu.',
        'Hướng dẫn chỉ ghi nhận lần hoàn thành đầu tiên, không tặng Xu; các lần sau là luyện tập lại và ẩn bảng công cụ luyện.',
        'Logic game tách khỏi FPS người chơi và vẫn chạy ổn định khi chuyển sang tab khác.',
      ],
    },
    {
      badge: 'LEO THÁP & THÀNH TỰU',
      badgeColor: 'rose',
      title: 'Cân Bằng Vé Tháp • Nút Bỏ Qua • 7 Thành Tựu Mới',
      items: [
        'Cân bằng vé quay rơi từ 10 tầng Tháp theo độ khó: Dễ 6 · Thường 12 · Khó 18 · Cao Thủ 24 vé (thay vì 55 vé cố định).',
        'Kho phụ kiện ngẫu nhiên khi Leo Tháp tự động lấy toàn bộ phụ kiện hiện có (không khóa 18 món cứng).',
        'Thêm nút "Bỏ qua (Không chọn phụ kiện)" và 7 Thành Tựu Leo Tháp mới (có thành tựu Tay Không Lên Đỉnh).',
      ],
    },
    {
      badge: 'PHỤ KIỆN & ĐỘT PHÁ',
      badgeColor: 'emerald',
      title: 'Đột Phá Phụ Kiện Lv.10 & Cân Bằng Chỉ Số',
      items: [
        'Đột phá Lv.10: chọn 1 trong 2 nhánh hiệu ứng riêng bằng Mảnh Rèn (rơi từ Boss Co-op: +2/người và Boss Tháp tầng 5 & 10: 1–4 mảnh tùy độ khó).',
        'Đổi chỉ số Giáp sang cộng thẳng giúp Giáp Titan hiệu quả rõ rệt hơn; mở giới hạn Đai Phá Thế lên đủ Lv.10.',
        'Bùa Hộ Mệnh tăng máu hồi sinh từ 25% → 40% theo cấp; mặt yếu phụ kiện tăng nhẹ theo cấp để cân bằng.',
      ],
    },
    {
      badge: 'CÂN BẰNG & HỆ THỐNG',
      badgeColor: 'sky',
      title: 'Burst • Boss Co-op • Nâng Cấp • Bảng Admin',
      items: [
        'Burst: sau khi dùng phải chờ hồi 5 giây và sát thương Burst không còn tính vào thanh cộng Nộ.',
        'Boss Co-op: tăng tổng thưởng lên 12.000 Xu (chia đều cho đội) kèm Mảnh Rèn.',
        'Giá nâng cấp tướng x3 cho tất cả nhân vật.',
        'Nâng cấp Admin: quản lý Mảnh Rèn, reset đột phá, reset lượt Leo Tháp ngày và kiểm duyệt BXH Thử Thách Tuần.',
      ],
    },
  ],
};

const PUBLIC_UPDATE_CODES: WhatsNewGiftCodeEntry[] = [
  { code: 'TAMBIETTITANVAMRBIT', reward: '300 Xu' },
  { code: 'UPDATE7VUIVE', reward: '300 Xu' },
];

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  onClose,
  onHideForOneHour,
  onGoToCredits,
  onOpenAdminEditor,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [liveContent, setLiveContent] = useState<WhatsNewPayload | null>(
    () => socialClient.getState().whatsNew
  );
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(
    () => Boolean(socialClient.getAdminState())
  );

  useEffect(() => {
    const unsub = socialClient.subscribe((snap) => {
      if (snap.whatsNew) {
        setLiveContent(snap.whatsNew);
      }
    });
    const unsubAdmin = socialClient.subscribeAdmin((adminSnap) => {
      setIsAdminUnlocked(Boolean(adminSnap));
    });
    void socialClient.fetchWhatsNew();
    return () => {
      unsub();
      unsubAdmin();
    };
  }, []);

  const display = liveContent && liveContent.sections?.length > 0 ? liveContent : DEFAULT_WHATS_NEW;
  const displayGiftCodes = Array.isArray(display.giftCodes)
    ? display.giftCodes
    : PUBLIC_UPDATE_CODES;
  const displayGiftTitle = display.giftTitle || 'Giftcode Quà Tặng';
  const displayGiftSubtitle =
    display.giftSubtitle || 'Nhập tại mục Credits để nhận ngay phần thưởng mỗi mã!';

  const handleCopy = async (code: string) => {
    soundEngine.playSfx('click');
    const copied = await copyTextToClipboard(code);
    if (copied) {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#141824] border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-[#0F131F]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                Có gì mới?
              </h2>
              <p className="text-[11px] font-mono-num text-amber-400 font-bold mt-0.5">
                {display.version} · {display.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playSfx('click');
              onClose();
            }}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Changelog Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {display.sections.map((item, sIdx) => (
            <div
              key={`${item.title}_${sIdx}`}
              className="bg-[#0F131F] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono-num font-bold uppercase ${
                    BADGE_COLOR_CLASSES[item.badgeColor] || BADGE_COLOR_CLASSES.amber
                  }`}
                >
                  {item.badge}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-white">
                  {item.title}
                </h3>
              </div>
              <ul className="space-y-1 text-xs sm:text-[13px] text-slate-300 leading-relaxed list-disc pl-4">
                {item.items.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          ))}

          {/* Giftcode Highlight Card */}
          {displayGiftCodes.length > 0 && (
            <div className="bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-400/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase text-amber-300">
                      {displayGiftTitle}
                    </div>
                    <div className="text-xs text-slate-300">{displayGiftSubtitle}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playSfx('click');
                    onGoToCredits();
                  }}
                  className="px-3.5 min-h-[36px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  Nhập ngay
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {displayGiftCodes.map((entry) => {
                  const isCopied = copiedCode === entry.code;
                  return (
                    <div
                      key={entry.code}
                      className="flex items-center justify-between gap-2 bg-slate-950/70 border border-amber-400/30 rounded-lg px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num text-xs sm:text-sm font-bold text-white truncate">
                          {entry.code}
                        </div>
                        <div className="text-[11px] font-mono-num text-amber-300 font-semibold truncate">
                          {entry.reward.startsWith('+') ? entry.reward : `+${entry.reward}`}
                        </div>
                      </div>
                      <button
                        onClick={() => handleCopy(entry.code)}
                        className="px-2.5 min-h-[34px] rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 shrink-0 whitespace-nowrap"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {isCopied ? 'Đã chép' : 'Copy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0F131F] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isAdminUnlocked && onOpenAdminEditor && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  onOpenAdminEditor();
                }}
                className="px-3.5 min-h-[40px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                Sửa Bảng &amp; Code (Admin)
              </button>
            )}
            {onHideForOneHour && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  onHideForOneHour();
                }}
                className="px-3.5 min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Clock className="w-3.5 h-3.5 text-slate-300" />
                Không hiển thị lại trong 1 giờ tới
              </button>
            )}
          </div>
          <button
            onClick={() => {
              soundEngine.playSfx('click');
              onClose();
            }}
            className="px-6 min-h-[40px] rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-lg font-bold uppercase tracking-wide transition-colors"
          >
            Đã hiểu, chiến thôi!
          </button>
        </div>
      </div>
    </div>
  );
};
