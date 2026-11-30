const updated = 'Cập nhật ngày 30/11/2026';

export const communityPolicies = {
  related: 'Chính sách liên quan',
  statusLink: 'Xem quyết định kiểm duyệt của bạn',
  contact: 'Email hỗ trợ Tripflix',
  guidelines: {
    title: 'Quy tắc cộng đồng',
    updated,
    intro: 'Quy tắc này áp dụng cho bài viết, ảnh, video, bình luận và các tương tác trên Tripflix.',
    sections: {
      respect: {
        title: 'Tôn trọng người khác',
        discussion:
          'Bạn có thể góp ý về một nơi lưu trú, chuyến đi hoặc trải nghiệm. Hãy tập trung vào điều bạn đã trải nghiệm và tránh công kích cá nhân.',
        harassment:
          'Tripflix cấm quấy rối, đe dọa, lăng mạ nhắm vào người khác và kích động phân biệt đối xử.',
      },
      spam: {
        title: 'Spam, quảng cáo và lừa đảo',
        spam: 'Tránh đăng hàng loạt bình luận lặp lại, quảng cáo không liên quan hoặc liên kết đánh lừa người đọc.',
        fraud:
          'Tripflix cấm giả mạo cơ sở lưu trú, nhân viên hoặc đơn vị hỗ trợ, cũng như dụ người khác chuyển tiền, tiết lộ mật khẩu hoặc mã xác thực.',
      },
      safety: {
        title: 'An toàn và nội dung có hại',
        violence:
          'Tripflix cấm nội dung đe dọa hoặc cổ vũ bạo lực, cổ súy cực đoan bạo lực và nội dung tình dục mang tính bóc lột.',
        information:
          'Khi chia sẻ thông tin ảnh hưởng đến an toàn chuyến đi, hãy kiểm tra nguồn và nói rõ điều bạn chưa xác minh.',
      },
      privacy: {
        title: 'Quyền riêng tư và quyền đối với nội dung',
        body: 'Chỉ đăng nội dung bạn có quyền chia sẻ. Hãy che thông tin của người khác, chẳng hạn như số điện thoại, giấy tờ tùy thân hoặc mã đặt chỗ, trừ khi họ đã đồng ý cho bạn công khai.',
      },
      reports: {
        title: 'Báo cáo nội dung',
        body: 'Chọn Báo cáo trên bài viết hoặc bình luận, chọn lý do phù hợp và mô tả ngắn gọn điều bạn thấy. Tripflix dùng báo cáo làm tín hiệu để xem xét nội dung.',
      },
    },
  },
  enforcement: {
    title: 'Kiểm duyệt và khiếu nại',
    updated,
    intro:
      'Xem khi nào Tripflix hạn chế bình luận hoặc khóa tài khoản, cách chúng tôi thông báo và cách bạn yêu cầu xem lại.',
    sections: {
      review: {
        title: 'Nội dung được xem xét như thế nào?',
        body: 'Tripflix có thể dùng bộ lọc tự động và báo cáo của người dùng để phát hiện nội dung cần xem xét. Khi cần, nội dung có thể được giữ lại hoặc ẩn tạm thời trong quá trình kiểm duyệt. Việc ẩn tạm thời không tính strike.',
      },
      restrictions: {
        title: 'Hạn chế bình luận và strike',
        cooldown:
          'Nếu hệ thống phát hiện bình luận được gửi dồn dập hoặc nhiều lượt khớp bộ lọc từ tục trong thời gian ngắn, Tripflix có thể tạm chặn gửi và sửa bình luận trong 15 phút. Bạn vẫn có thể đăng nhập.',
        strike:
          'Khi kiểm duyệt viên xác nhận vi phạm và gỡ nội dung, hệ thống ghi một điểm vi phạm (strike). Strike có hiệu lực 90 ngày. Lần đầu nhận strike, quyền gửi và sửa bình luận bị hạn chế trong 24 giờ.',
      },
      lock: {
        title: 'Khi nào tài khoản bị khóa?',
        repeat:
          'Tripflix có thể khóa tài khoản nếu một vi phạm mới xảy ra sau khi thời hạn hạn chế bình luận do strike trước đã kết thúc và strike trước vẫn còn hiệu lực.',
        severe:
          'Với vi phạm nghiêm trọng, chẳng hạn như lừa đảo hoặc nội dung cực đoan, quản trị viên có thể xác nhận và gỡ nội dung, dẫn đến khóa tài khoản ngay.',
        duration:
          'Khi tài khoản bị khóa, các phiên đăng nhập bị thu hồi. Khóa tài khoản không tự hết hạn. Quản trị viên có thể mở khóa sau khi xem xét.',
      },
      notices: {
        title: 'Thông báo xử lý',
        body: 'Khi hạn chế bình luận, ghi strike hoặc khóa tài khoản, Tripflix gửi email đến địa chỉ đăng ký. Email nêu lý do, thời điểm hết hạn nếu có và cách yêu cầu xem lại. Với vi phạm đã xác nhận, email có mã quyết định.',
      },
      appeals: {
        title: 'Cách khiếu nại',
        signedIn:
          'Trong 30 ngày kể từ quyết định, nếu còn đăng nhập được, mở Tài khoản → Kiểm duyệt, chọn quyết định tương ứng và gửi khiếu nại nếu nút này khả dụng.',
        locked:
          'Nếu tài khoản bị khóa, gửi mã quyết định và lý do đề nghị xem lại đến tripflixandgo@gmail.com trong 30 ngày kể từ quyết định. Dùng địa chỉ email đã đăng ký với Tripflix.',
        cooldown:
          'Nếu chỉ bị chặn bình luận tự động và không có mã quyết định, bạn có thể liên hệ qua cùng địa chỉ hỗ trợ và nêu thời điểm nhận thông báo.',
        result:
          'Nếu quyết định bị đảo, Tripflix gỡ strike và chế tài dựa trên quyết định đó. Khi có nhiều quyết định, thời hạn hạn chế của các quyết định còn hiệu lực vẫn được áp dụng.',
      },
    },
  },
} as const;
