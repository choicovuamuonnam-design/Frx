import React, { useState } from 'react';
import { X, Sparkles, Gift, Copy, Check, ArrowRight } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface WhatsNewModalProps {
  onClose: () => void;
  onGoToCredits: () => void;
}

const UPDATE_ITEMS = [
  {
    badge: 'LÀM LẠI NHÂN VẬT · UPDATE 6',
    badgeClass: 'bg-amber-500/20 border-amber-400/50 text-amber-300',
    title: 'Hana — Thiên Thần Ánh Sáng (Làm lại từ Thiên Thần)',
    details: [
      'Nội tại mới: Nhảy lên không trung rồi lướt (Dash) sẽ kích hoạt bay tự do trong 2 giây.',
      'Chiêu 1 — Nấc Thang Jacob: Tự động ngắm mục tiêu đối thủ, phóng cột tia vàng theo chiều dọc kèm các thiên thần nhỏ bay xung quanh.',
      'Chiêu Nộ 1: Kích hoạt bay tự do hoàn toàn trên không trong 10 giây.',
      'Chiêu Nộ 2 — Vòng Tròn Sinh Mệnh: Tạo vòng hào quang bao quanh bản thân, hồi 20 HP/giây.',
      'Chiêu Nộ 3 — Nấc Thang Jacob Ultimate: Triệu hồi Nấc Thang Jacob khổng lồ phá block với sát thương ánh sáng cực lớn.',
    ],
  },
  {
    badge: 'LÀM LẠI KỸ NĂNG',
    badgeClass: 'bg-sky-500/20 border-sky-400/50 text-sky-300',
    title: 'Kashimo — Nâng Cấp Thiên Lôi & Bộ Nộ Điện Quang',
    details: [
      'Chiêu 3 — Thiên Lôi Giáng Thế: Tia sét đánh thẳng xuống ngay lập tức không còn độ trễ cảnh báo.',
      'Chiêu Nộ 1: Tạo 3 quả cầu điện xoay quanh Kashimo, tự động bắn tia điện vào đối thủ.',
      'Chiêu Nộ 2: Triệu hồi Hổ Điện lao tới và khạc lửa điện tấn công liên hoàn.',
      'Chiêu Nộ 3: Triệu hồi bão sét đánh liên tục xuống các vị trí ngẫu nhiên trên bản đồ trong 4 giây.',
    ],
  },
  {
    badge: 'LÀM LẠI KỸ NĂNG',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300',
    title: 'Uraume — Làm Lại Toàn Bộ Kỹ Năng & Thiên Thạch Băng',
    details: [
      'Chiêu 1 — Sương Tịnh: Tạo làn băng sương đóng băng kẻ địch và làm chậm sau khi tan băng.',
      'Chiêu 2 — Băng Gai: Phóng nhiều gai băng lao về phía trước.',
      'Chiêu 3 — Phản Chuyển Thuật Thức: Hồi phục ngay 20% máu tối đa.',
      'Chiêu Nộ 1 & 2: Sương Tịnh & Băng Gai (Lượng Xuất Cực Đại) với uy lực, tầm đánh và khả năng đóng băng vượt trội.',
      'Chiêu Nộ 3: Triệu hồi Thiên Thạch Băng lao xuống đóng băng toàn bộ bản đồ và gây sát thương cực lớn.',
    ],
  },
  {
    badge: 'CÂN BẰNG ĐẤU SĨ',
    badgeClass: 'bg-purple-500/20 border-purple-400/50 text-purple-300',
    title: 'Điều chỉnh Gojo, Sukuna, Uraume, Dr. Strange & Bình Tubi',
    details: [
      'Tăng x1.5 toàn bộ sát thương gây ra cho Sukuna, Gojo và Uraume.',
      'Gojo khi kích hoạt Nộ: Cả 3 chiêu thức (Thương, Hách, Hư Thức Tử) đều phá được đỡ đòn (Block) và không thể block.',
      'Dr. Strange: Thời gian hồi chiêu 3 (Ảo Ảnh Đa Vũ Trụ) tăng lên 10 giây.',
      'Bình Tubi: Phản chiêu (36/36) chỉ được phép khóa và phản lại duy nhất 1 loại chiêu thức đầu tiên đánh trúng mình.',
    ],
  },
  {
    badge: 'CỬA HÀNG & THỬ THÁCH',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300',
    title: 'Mở khóa & Nâng cấp Level Nhân vật trong Shop',
    details: [
      'Mua nhân vật mới trong Cửa hàng: Cần đủ Vàng (Coins) và đánh thắng 10 trận Bot độ khó Expert sử dụng chính nhân vật muốn mở khóa làm đối thủ (VD: Gojo cần thắng 10 Gojo Bot Expert).',
      'Nâng cấp Level nhân vật (Lv.2, Lv.3): Ngoài Vàng, mỗi nhân vật cần hoàn thành nhiệm vụ đặc biệt riêng khi chiến đấu với Bot Normal trở lên.',
    ],
  },
];

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ onClose, onGoToCredits }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    soundEngine.playSfx('click');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('UDP6').catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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
                BẢN CẬP NHẬT UPDATE 6 · FRX ARENA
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
          {UPDATE_ITEMS.map((item) => (
            <div
              key={item.title}
              className="bg-[#0F131F] border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono-num font-bold uppercase ${item.badgeClass}`}
                >
                  {item.badge}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-white">
                  {item.title}
                </h3>
              </div>
              <ul className="space-y-1 text-xs sm:text-[13px] text-slate-300 leading-relaxed list-disc pl-4">
                {item.details.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          ))}

          {/* Giftcode Highlight Card */}
          <div className="bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-400/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="text-xs font-bold uppercase text-amber-300">
                  Giftcode Quà Tặng Update 6 (+300 Vàng)
                </div>
                <div className="text-xs text-slate-300">
                  Nhập mã{' '}
                  <strong className="font-mono-num text-white bg-slate-900 px-2 py-0.5 rounded border border-amber-400/40">
                    UDP6
                  </strong>{' '}
                  tại mục <strong>Credits</strong> để nhận ngay <strong>300 Vàng</strong>!
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                className="px-3 min-h-[38px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã chép' : 'Copy mã'}
              </button>
              <button
                onClick={() => {
                  soundEngine.playSfx('click');
                  onGoToCredits();
                }}
                className="px-3.5 min-h-[38px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                Nhập ngay
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0F131F] flex justify-end">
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
