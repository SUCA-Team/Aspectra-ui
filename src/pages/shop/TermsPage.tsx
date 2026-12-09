import type { ReactNode } from 'react'
import { PHASE2 } from '@/config/features'

/**
 * Điều khoản sử dụng — nơi công bố tính chất mô phỏng của danh mục và của thanh toán trực tuyến
 * (báo cáo mục 4.1.4 "Minh bạch về dữ liệu mô phỏng", mục 5.3.8). Các màn hình nghiệp vụ không đặt
 * ghi chú trình diễn; mọi thông tin loại này tập trung ở đây.
 * Nội dung chính sách cửa hàng (đổi trả, bảo hành) lấy theo khối cam kết trên thiết kế MH-02.
 */
export default function TermsPage() {
  return (
    <article
      data-screen="TERMS"
      className="blk mx-auto mt-6 flex max-w-3xl flex-col gap-6 leading-relaxed"
    >
      <header>
        <h1 className="title-page">Điều khoản sử dụng</h1>
        <p className="mt-2 text-muted">Áp dụng cho website Aspectra.</p>
      </header>

      <Section id="du-lieu" title="Dữ liệu sản phẩm và đánh giá">
        <p>
          Aspectra là sản phẩm của một đồ án học thuật. Danh mục sản phẩm trên website là{' '}
          <b>dữ liệu mô phỏng</b> do nhóm thực hiện xây dựng; giá, tồn kho và thông số không phản
          ánh sản phẩm đang bán trên thị trường. Hình ảnh sản phẩm thuộc về hãng sản xuất và nguồn
          công bố, chỉ dùng để minh họa trong đồ án, không dùng để mua bán. Số hotline, Zalo và địa
          chỉ email hỗ trợ cũng là thông tin mô phỏng.
        </p>
        <p>
          Đánh giá ban đầu lấy từ tập dữ liệu nghiên cứu UIT-ViSFD (Trường Đại học Công nghệ Thông
          tin, ĐHQG-HCM), được dùng cho mục đích nghiên cứu theo điều khoản của nhóm tác giả. Kết
          quả xếp hạng và tỉ lệ khen, chê chỉ minh họa cơ chế phân tích theo khía cạnh, không phải
          đánh giá về chất lượng của sản phẩm thương mại có thật.
        </p>
        <p>
          Kết quả phân tích do mô hình tự động tạo ra nên có thể sai, đặc biệt với câu mỉa mai hoặc
          khen chê lẫn lộn. Mỗi con số đều dẫn về các đánh giá gốc để bạn tự kiểm chứng.
        </p>
      </Section>

      <Section id="thanh-toan" title="Thanh toán">
        <p>
          Thanh toán trực tuyến trên Aspectra <b>chỉ là giả lập</b>: không kết nối cổng thanh toán
          thật, không có giao dịch tiền thật và không trừ tiền. Website không thu và không lưu số
          thẻ hay bất kỳ thông tin thanh toán nào.
        </p>
      </Section>

      <Section id="mua-hang" title="Hướng dẫn mua hàng">
        <p>
          Thêm sản phẩm vào giỏ, nhập thông tin nhận hàng và chọn thanh toán khi nhận hàng (COD)
          hoặc thanh toán trực tuyến. Bạn tự hủy được đơn khi đơn còn chờ thanh toán hoặc chờ xác
          nhận. Sau khi nhận hàng, bạn có thể viết đánh giá cho từng sản phẩm trong đơn.
        </p>
      </Section>

      <Section id="doi-tra" title="Chính sách đổi trả">
        <p>Đổi trả trong 7 ngày nếu sản phẩm lỗi do nhà sản xuất.</p>
      </Section>

      <Section id="bao-hanh" title="Chính sách bảo hành">
        <p>Bảo hành 12 tháng tại trung tâm bảo hành của hãng.</p>
      </Section>

      <Section id="bao-mat" title="Chính sách bảo mật">
        <p>
          Họ tên, số điện thoại và địa chỉ nhận hàng chỉ dùng để xử lý đơn; chỉ bạn và nhân viên bán
          hàng xem được. Đánh giá hiển thị công khai không kèm thông tin định danh người viết. Văn
          bản bạn nhập ở chức năng phân tích tức thời không được lưu lại.
          {PHASE2.contactForm && ' Họ tên, email và nội dung gửi ở trang Liên hệ chỉ dùng để trả lời bạn.'}
        </p>
        <p>
          Website không gửi nội dung đánh giá hay dữ liệu người dùng tới dịch vụ bên ngoài. Mật khẩu
          chỉ được lưu dưới dạng băm.
        </p>
      </Section>
    </article>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-28 flex-col gap-2">
      <h2 className="h2">{title}</h2>
      {children}
    </section>
  )
}
