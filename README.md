# Tài xế Xanh SM — Thành phố xanh

Game lái xe 3D mini chạy trực tiếp trên trình duyệt bằng HTML, CSS, JavaScript thuần và Three.js từ CDN. Mô hình xe, thành phố và giao thông đều được dựng từ hình khối cơ bản, không cần tải tài nguyên 3D riêng hay cài đặt bước build.

## Chạy game

- Mở `index.html` bằng trình duyệt có hỗ trợ JavaScript modules và WebGL. Nếu trình duyệt chặn ES module khi mở tệp `file://`, chạy một máy chủ tĩnh đơn giản trong thư mục dự án, ví dụ `python3 -m http.server 8000`, rồi mở `http://localhost:8000`.
- Để deploy GitHub Pages, đưa bốn tệp `index.html`, `style.css`, `game.js`, `README.md` lên nhánh hoặc thư mục Pages mong muốn và chọn nguồn triển khai tương ứng. Không cần build.
- Game cần kết nối Internet để tải Three.js từ jsDelivr CDN.

## Điều khiển

- Máy tính: `WASD` hoặc phím mũi tên để lái; `Space` để phanh.
- Điện thoại: dùng cụm nút cảm ứng ở hai góc dưới màn hình. Có thể giữ đồng thời ga và rẽ.
- Nút **Góc nhìn** chuyển giữa camera bám đuôi và camera nhìn cao; **Cửa hàng** dùng tiền cuốc xe để mở khóa ô tô.

Tiền, xe đã mở khóa, số cuốc và đánh giá được lưu tự động trong `localStorage` của trình duyệt.
