# Thế Giới Điện Ảnh

Bản dựng web từ hai file Illustrator. `web.ai` là mẫu trang chủ, `wed-2.ai` là mẫu trang bài Hexed. Ảnh và logo được trích từ hai file gốc. Giao diện dùng Manrope thay cho SVN-Gilroy vì bộ bàn giao chưa kèm tệp font web. Giấy phép OFL nằm trong `public/fonts/`.

## Xem và triển khai

Cần Node.js 22 trở lên để build. Lệnh xem trước dùng Python 3.

```sh
npm run build
npm run preview
```

Mở http://127.0.0.1:4173/. Cũng có thể mở trực tiếp `dist/index.html`. Nếu import repo vào Vercel, `vercel.json` đã đặt lệnh build và thư mục `dist`.

## Cập nhật nội dung

- `content/stories.json` chứa tiêu đề, ảnh bìa, đoạn tóm tắt, chuyên mục và vị trí hiển thị trên trang chủ. Tên tệp ảnh trong `public/assets/` phải khớp trường `image`. Ví dụ `image: "spider"` dùng ảnh `spider.webp`.
- `content/hexed.json` chứa bài phân tích Hexed, thông tin phim và các bình luận minh họa từ bản thiết kế. Nội dung các bài còn lại nằm trong `content/stories.json`. Mục `sources` lưu nguồn dùng để kiểm tra dữ kiện. Ảnh tư liệu bổ sung có ghi tác giả, giấy phép và thay đổi ngay dưới ảnh.
- Khi thêm bài, đặt `id` không dấu và duy nhất, điền `summary` cho đoạn dẫn và `body` cho thân bài. Mỗi phần tử trong `body` là một đoạn `{"paragraph":"Nội dung đoạn văn"}`, một đề mục `{"heading":"Tên đề mục"}` hoặc ảnh `{"image":"ten-anh","alt":"Mô tả ảnh","caption":"Chú thích"}`. Có thể dùng cấu trúc này để soạn nháp bằng AI rồi duyệt lại nội dung và ảnh trước khi đưa vào repo.
- Chạy `npm run build` sau mỗi lần chỉnh. Mỗi tin và chuyên mục có đường dẫn riêng.

Bình luận thử ở bài Hexed lưu trên trình duyệt của người đọc. Bản dựng dùng các tệp nội dung trong repo để cập nhật bài và hiển thị banner quảng cáo mẫu. Logo, thông tin tòa soạn, ảnh bìa và một số ảnh trong bài lấy từ bộ thiết kế đã bàn giao.
