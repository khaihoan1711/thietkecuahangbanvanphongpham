// ============================================================
// NGƯỜI DÙNG: đăng ký, đăng nhập, trang tài khoản, thanh toán và đặt hàng
// ============================================================

const pageRoot = document.getElementById("page-view");

// Vẽ lại các liên kết tài khoản ở thanh trên cùng theo trạng thái đăng nhập.
function renderAccountLinks() {
  const element = document.getElementById("account-links");
  const user = currentUser();

  if (!user) {
    element.innerHTML = /* HTML */ `
      <a
        href="#"
        data-login
      >
        Đăng nhập
      </a>
      <a
        href="#"
        data-register
      >
        Đăng ký
      </a>
    `;

    return;
  }

  element.innerHTML = /* HTML */ `
    <span class="hello">
      Xin chào,
      <b>${esc(user.fullName)}</b>
    </span>
    ${user.role === "admin"
      ? '<a class="admin-link" href="#quan-tri">Quản trị</a>'
      : ""}
    <a href="#tai-khoan">Tài khoản</a>
    <button
      type="button"
      data-action="logout"
    >
      Đăng xuất
    </button>
  `;
}

// Gọi sau khi đăng nhập, đăng ký hoặc đăng xuất để cập nhật giao diện.
function afterAuthChange(goToAdmin) {
  renderAccountLinks();

  // Admin vừa đăng nhập từ trang bán hàng thì vào thẳng khu quản trị.
  if (goToAdmin && isAdmin() && currentView === "home") {
    goTo("#quan-tri");

    return;
  }

  route();
}

actions.logout = () => {
  logoutUser();
  renderAccountLinks();
  toast("Bạn đã đăng xuất.");
  goTo("#");
};

// ---------- Hộp thoại đăng nhập và đăng ký ----------

function openLoginModal() {
  openModal(
    "Đăng nhập",
    /* HTML */ `
      <form
        class="stack-form"
        data-form="login"
        novalidate
      >
        ${fieldHtml({
          name: "email",
          label: "Email",
          type: "email",
          autocomplete: "email",
        })}
        ${fieldHtml({
          name: "password",
          label: "Mật khẩu",
          type: "password",
          autocomplete: "current-password",
        })}
        <label class="check">
          <input
            type="checkbox"
            name="remember"
            checked
          />
          Ghi nhớ đăng nhập
        </label>
        <p
          class="form-error"
          data-form-error
          role="alert"
        ></p>
        <button
          class="btn"
          type="submit"
        >
          Đăng nhập
        </button>
        <p class="switch-auth">
          Chưa có tài khoản?
          <a
            href="#"
            data-register
          >
            Đăng ký
          </a>
        </p>
      </form>
    `,
    "sm",
  );
}

function openRegisterModal() {
  openModal(
    "Đăng ký",
    /* HTML */ `
      <form
        class="stack-form"
        data-form="register"
        novalidate
      >
        ${fieldHtml({ name: "fullName", label: "Họ và tên", autocomplete: "name" })}
        ${fieldHtml({
          name: "email",
          label: "Email",
          type: "email",
          autocomplete: "email",
        })}
        ${fieldHtml({
          name: "phone",
          label: "Số điện thoại",
          type: "tel",
          autocomplete: "tel",
        })}
        ${fieldHtml({
          name: "password",
          label: "Mật khẩu",
          type: "password",
          autocomplete: "new-password",
        })}
        ${fieldHtml({
          name: "confirmPassword",
          label: "Xác nhận mật khẩu",
          type: "password",
          autocomplete: "new-password",
        })}
        <p
          class="form-error"
          data-form-error
          role="alert"
        ></p>
        <button
          class="btn"
          type="submit"
        >
          Đăng ký
        </button>
        <p class="switch-auth">
          Đã có tài khoản?
          <a
            href="#"
            data-login
          >
            Đăng nhập
          </a>
        </p>
      </form>
    `,
    "sm",
  );
}

formHandlers.login = (form) => {
  const values = readForm(form);
  const errors = {};

  if (values.email.trim() === "") {
    errors.email = "Vui lòng nhập email";
  } else if (!isEmailFormat(values.email)) {
    errors.email = "Email không hợp lệ (ví dụ: ten@gmail.com)";
  }

  if (values.password === "") {
    errors.password = "Vui lòng nhập mật khẩu";
  }

  if (showFormErrors(form, errors)) {
    return;
  }

  // Kiểm tra với danh sách tài khoản trong LocalStorage.
  const result = loginUser(values.email, values.password, values.remember);

  if (!result.ok) {
    form.querySelector("[data-form-error]").textContent = result.message;
    toast(result.message, "error");

    return;
  }

  closeModal();
  toast("Đăng nhập thành công!");
  afterAuthChange(true);
};

formHandlers.register = (form) => {
  const values = readForm(form);
  const errors = {};

  if (values.fullName.trim() === "") {
    errors.fullName = "Vui lòng nhập họ và tên";
  }

  if (values.email.trim() === "") {
    errors.email = "Vui lòng nhập email";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Email phải là địa chỉ Gmail (ví dụ: ten@gmail.com)";
  }

  if (values.phone.trim() === "") {
    errors.phone = "Vui lòng nhập số điện thoại";
  } else if (!isValidPhone(values.phone)) {
    errors.phone = "Số điện thoại không hợp lệ (ví dụ: 0901234567)";
  }

  if (values.password === "") {
    errors.password = "Vui lòng nhập mật khẩu";
  } else if (values.password.length < 6) {
    errors.password = "Mật khẩu phải có ít nhất 6 ký tự";
  }

  if (values.confirmPassword === "") {
    errors.confirmPassword = "Vui lòng xác nhận mật khẩu";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp";
  }

  if (showFormErrors(form, errors)) {
    return;
  }

  // Lưu tài khoản mới vào LocalStorage (có kiểm tra email đã đăng ký) và đăng nhập luôn.
  const result = registerUser(values);

  if (!result.ok) {
    showFormErrors(form, { email: result.message });
    form.querySelector("[data-form-error]").textContent = result.message;

    return;
  }

  closeModal();
  toast("Đăng ký thành công! Chào mừng bạn đến KhaiHoanShop.");
  afterAuthChange(false);
};

// ---------- Trang yêu cầu đăng nhập ----------

// Hiện khi người chưa đăng nhập vào trang cần đăng nhập (tài khoản, quản trị).
function renderLoginRequired(message) {
  showView("page");
  pageRoot.innerHTML = /* HTML */ `
    <section class="page-section">
      <div class="wrap notice-box">
        <h1>Cần đăng nhập</h1>
        <p>${esc(message)}</p>
        <button
          type="button"
          class="btn"
          data-login
        >
          Đăng nhập
        </button>
      </div>
    </section>
  `;
}

// ---------- Trang tài khoản ----------

const accountTabs = [
  { id: "profile", label: "Thông tin cá nhân" },
  { id: "orders", label: "Đơn hàng của tôi" },
  { id: "address", label: "Địa chỉ" },
  { id: "password", label: "Đổi mật khẩu" },
];

// Mã đơn hàng đang mở chi tiết trong tab "Đơn hàng của tôi"
let openOrderId = null;

function renderAccountPage(tab) {
  const user = currentUser();

  if (!user) {
    renderLoginRequired("Vui lòng đăng nhập để xem tài khoản của bạn.");

    return;
  }

  const activeTab = accountTabs.some((item) => item.id === tab) ? tab : "profile";
  const nav = accountTabs
    .map(
      (item) => /* HTML */ `
        <a
          href="#tai-khoan/${item.id}"
          class="${item.id === activeTab ? "active" : ""}"
        >
          ${esc(item.label)}
        </a>
      `,
    )
    .join("");

  showView("page");
  document.title = "Tài khoản — KhaiHoanShop";
  pageRoot.innerHTML = /* HTML */ `
    <section class="page-section">
      <div class="wrap">
        <h1 class="page-title">Tài khoản của tôi</h1>
        <div class="account-layout">
          <nav
            class="account-nav"
            aria-label="Tài khoản"
          >
            ${nav}
            ${user.role === "admin" ? '<a href="#quan-tri">Khu vực quản trị</a>' : ""}
            <button
              type="button"
              data-action="logout"
            >
              Đăng xuất
            </button>
          </nav>
          <section
            class="account-panel"
            id="account-panel"
          >
            ${accountPanelHtml(activeTab, user)}
          </section>
        </div>
      </div>
    </section>
  `;
  window.scrollTo({ top: 0, behavior: "instant" });
}

function accountPanelHtml(tab, user) {
  if (tab === "orders") {
    return ordersPanelHtml(user);
  }

  if (tab === "address") {
    return addressBookHtml(user);
  }

  if (tab === "password") {
    return /* HTML */ `
      <form
        class="stack-form"
        data-form="password"
        novalidate
      >
        <h2>Đổi mật khẩu</h2>
        ${fieldHtml({
          name: "currentPassword",
          label: "Mật khẩu hiện tại",
          type: "password",
          autocomplete: "current-password",
        })}
        ${fieldHtml({
          name: "newPassword",
          label: "Mật khẩu mới",
          type: "password",
          autocomplete: "new-password",
        })}
        ${fieldHtml({
          name: "confirmPassword",
          label: "Xác nhận mật khẩu mới",
          type: "password",
          autocomplete: "new-password",
        })}
        <button
          class="btn"
          type="submit"
        >
          Đổi mật khẩu
        </button>
      </form>
    `;
  }

  return /* HTML */ `
    <form
      class="stack-form"
      data-form="profile"
      novalidate
    >
      <h2>Thông tin cá nhân</h2>
      ${fieldHtml({
        name: "fullName",
        label: "Họ và tên",
        value: user.fullName,
        autocomplete: "name",
      })}
      ${fieldHtml({
        name: "email",
        label: "Email",
        type: "email",
        value: user.email,
        autocomplete: "email",
      })}
      ${fieldHtml({
        name: "phone",
        label: "Số điện thoại",
        type: "tel",
        value: user.phone,
        autocomplete: "tel",
      })}
      <button
        class="btn"
        type="submit"
      >
        Lưu thay đổi
      </button>
    </form>
  `;
}

// Danh sách đơn hàng của người dùng, kèm theo dõi trạng thái và hủy đơn đang chờ xác nhận.
function ordersPanelHtml(user) {
  const list = getUserOrders(user);

  if (list.length === 0) {
    return /* HTML */ `
      <h2>Đơn hàng của tôi</h2>
      <p class="empty-note">
        Bạn chưa có đơn hàng nào.
        <a href="#tat-ca">Bắt đầu mua sắm</a>
      </p>
    `;
  }

  const cards = list
    .map((order) => {
      const isOpen = openOrderId === order.id;

      return /* HTML */ `
        <li class="order-card">
          <div class="order-card-head">
            <div>
              <strong>Mã đơn hàng: ${esc(order.id)}</strong>
              <span class="muted">Ngày đặt: ${formatDate(order.createdAt)}</span>
            </div>
            ${statusBadge(order.status)}
          </div>
          <div class="order-card-foot">
            <span>
              Tổng tiền:
              <b class="price">${money(order.total)}</b>
            </span>
            <span class="order-card-actions">
              ${order.status === "pending"
                ? '<button type="button" class="link-danger" data-action="cancel-order" data-id="' +
                  esc(order.id) +
                  '">Hủy đơn</button>'
                : ""}
              <button
                type="button"
                class="link"
                data-action="toggle-order"
                data-id="${esc(order.id)}"
                aria-expanded="${isOpen}"
              >
                ${isOpen ? "Ẩn chi tiết" : "Xem chi tiết"}
              </button>
            </span>
          </div>
          ${isOpen
            ? '<div class="order-card-detail">' +
              orderTrackerHtml(order.status) +
              orderDetailHtml(order) +
              (order.payment === "bank" && order.status === "pending"
                ? bankQrHtml(order.total, order.id)
                : "") +
              "</div>"
            : ""}
        </li>
      `;
    })
    .join("");

  return '<h2>Đơn hàng của tôi</h2><ul class="order-list">' + cards + "</ul>";
}

// Vẽ lại riêng khung nội dung của trang tài khoản (không đổi tab).
function refreshAccountPanel() {
  const panel = document.getElementById("account-panel");
  const user = currentUser();

  if (panel && user) {
    panel.innerHTML = ordersPanelHtml(user);
  }
}

actions["toggle-order"] = (button) => {
  openOrderId = openOrderId === button.dataset.id ? null : button.dataset.id;
  refreshAccountPanel();
};

actions["cancel-order"] = (button) => {
  const orderId = button.dataset.id;

  confirmDialog({
    title: "Hủy đơn hàng",
    message:
      "Bạn có chắc muốn hủy đơn hàng " + orderId + "? Thao tác này không thể hoàn tác.",
    confirmLabel: "Hủy đơn hàng",
    danger: true,
    onConfirm: () => {
      const result = updateOrderStatus(orderId, "cancelled");

      if (result.ok) {
        toast("Đã hủy đơn hàng " + orderId + ".");
      } else {
        toast(result.message, "error");
      }

      refreshAccountPanel();
    },
  });
};

formHandlers.profile = (form) => {
  const values = readForm(form);
  const errors = {};

  if (values.fullName.trim() === "") {
    errors.fullName = "Vui lòng nhập họ và tên";
  }

  if (values.email.trim() === "") {
    errors.email = "Vui lòng nhập email";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Email phải là địa chỉ Gmail (ví dụ: ten@gmail.com)";
  }

  if (values.phone.trim() === "") {
    errors.phone = "Vui lòng nhập số điện thoại";
  } else if (!isValidPhone(values.phone)) {
    errors.phone = "Số điện thoại không hợp lệ (ví dụ: 0901234567)";
  }

  if (showFormErrors(form, errors)) {
    return;
  }

  const result = updateProfile(values);

  if (!result.ok) {
    showFormErrors(form, { email: result.message });
    toast(result.message, "error");

    return;
  }

  renderAccountLinks();
  toast("Đã lưu thông tin cá nhân.");
};

// ---------- Sổ địa chỉ (tối đa 3 địa chỉ, địa chỉ đầu tiên là mặc định) ----------

// Ô nhập đang mở: "new" (thêm mới), mã địa chỉ (đang sửa) hoặc null (đóng).
let editingAddressId = null;

// Các ô của một địa chỉ có người nhận. Dùng ở sổ địa chỉ và trang thanh toán.
function addressFieldsHtml(values) {
  return (
    '<div class="form-grid">' +
    fieldHtml({
      name: "fullName",
      label: "Họ tên người nhận",
      value: values.fullName || "",
      autocomplete: "name",
    }) +
    fieldHtml({
      name: "phone",
      label: "Số điện thoại",
      type: "tel",
      value: values.phone || "",
      autocomplete: "tel",
    }) +
    selectHtml({
      name: "province",
      label: "Tỉnh / Thành phố",
      value: isProvince(values.province) ? values.province : "",
      options: [
        { value: "", label: "— Chọn tỉnh / thành phố —" },
        ...PROVINCES.map((name) => ({ value: name, label: name })),
      ],
    }) +
    fieldHtml({
      name: "ward",
      label: "Phường / Xã",
      value: values.ward || "",
      placeholder: "Ví dụ: Phường Hải Châu",
    }) +
    fieldHtml({
      name: "address",
      label: "Số nhà, tên đường",
      value: values.address || "",
      placeholder: "Ví dụ: 45 Trần Phú",
      autocomplete: "street-address",
    }) +
    "</div>"
  );
}

function addressBookHtml(user) {
  const list = user.addresses || [];
  const isFull = list.length >= MAX_ADDRESSES;
  const editing =
    editingAddressId === "new"
      ? { fullName: user.fullName, phone: user.phone }
      : list.find((item) => item.id === editingAddressId);
  const cards = list
    .map(
      (item, index) => /* HTML */ `
        <li class="address-card ${index === 0 ? "default" : ""}">
          <div>
            <strong>${esc(item.fullName)}</strong>
            <span class="muted">· ${esc(item.phone)}</span>
            ${index === 0 ? '<span class="address-badge">Mặc định</span>' : ""}
          </div>
          <p>${esc(formatAddress(item))}</p>
          ${isProvince(item.province)
            ? ""
            : '<p class="address-warning">Tỉnh / thành phố đã thay đổi sau sáp nhập: vui lòng bấm “Sửa” để chọn lại.</p>'}
          <div class="address-actions">
            <button
              type="button"
              class="btn light small"
              data-action="address-edit"
              data-id="${esc(item.id)}"
            >
              Sửa
            </button>
            ${index > 0
              ? '<button type="button" class="btn light small" data-action="address-default" data-id="' +
                esc(item.id) +
                '">Đặt làm mặc định</button>'
              : ""}
            <button
              type="button"
              class="btn light small danger-text"
              data-action="address-delete"
              data-id="${esc(item.id)}"
            >
              Xóa
            </button>
          </div>
        </li>
      `,
    )
    .join("");
  const formHtml = editing
    ? /* HTML */ `
        <form
          class="stack-form panel address-form"
          data-form="address"
          novalidate
        >
          <h3>${editingAddressId === "new" ? "Thêm địa chỉ mới" : "Sửa địa chỉ"}</h3>
          ${addressFieldsHtml(editing)}
          <div class="buttons">
            <button
              class="btn"
              type="submit"
            >
              ${editingAddressId === "new" ? "Lưu địa chỉ" : "Cập nhật địa chỉ"}
            </button>
            <button
              type="button"
              class="btn light"
              data-action="address-cancel"
            >
              Hủy
            </button>
          </div>
        </form>
      `
    : "";

  return /* HTML */ `
    <div class="address-book">
      <div class="address-head">
        <div>
          <h2>Sổ địa chỉ</h2>
          <p class="muted">
            Lưu tối đa ${MAX_ADDRESSES} địa chỉ (${list.length}/${MAX_ADDRESSES}). Khi
            thanh toán, bạn chọn một trong các địa chỉ này.
          </p>
        </div>
        ${editing
          ? ""
          : '<button type="button" class="btn small" data-action="address-new"' +
            (isFull ? " disabled" : "") +
            ">+ Thêm địa chỉ</button>"}
      </div>
      ${list.length === 0 && !editing
        ? '<p class="address-empty">Bạn chưa có địa chỉ giao hàng nào. Bấm “Thêm địa chỉ” để thêm.</p>'
        : ""}
      <ul class="address-list">
        ${cards}
      </ul>
      ${formHtml}
    </div>
  `;
}

function refreshAddressBook() {
  const panel = document.getElementById("account-panel");
  const user = currentUser();

  if (panel && user) {
    panel.innerHTML = addressBookHtml(user);
  }
}

actions["address-new"] = () => {
  editingAddressId = "new";
  refreshAddressBook();
};

actions["address-edit"] = (button) => {
  editingAddressId = button.dataset.id;
  refreshAddressBook();
};

actions["address-cancel"] = () => {
  editingAddressId = null;
  refreshAddressBook();
};

actions["address-default"] = (button) => {
  setDefaultAddress(button.dataset.id);
  refreshAddressBook();
  toast("Đã đặt làm địa chỉ mặc định.");
};

actions["address-delete"] = (button) => {
  const user = currentUser();
  const item = ((user && user.addresses) || []).find(
    (address) => address.id === button.dataset.id,
  );

  if (!item) {
    return;
  }

  confirmDialog({
    title: "Xóa địa chỉ",
    message:
      'Xóa địa chỉ "' + formatAddress(item) + '"? Đơn hàng đã đặt không bị ảnh hưởng.',
    confirmLabel: "Xóa",
    danger: true,
    onConfirm: () => {
      deleteAddress(item.id);
      if (editingAddressId === item.id) editingAddressId = null;
      refreshAddressBook();
      toast("Đã xóa địa chỉ.");
    },
  });
};

formHandlers.address = (form) => {
  const values = readForm(form);

  if (showFormErrors(form, validateAddressValues(values))) {
    return;
  }

  const isNew = editingAddressId === "new";
  const result = saveAddress(values, isNew ? undefined : editingAddressId);

  if (!result.ok) {
    toast(result.message, "error");
    return;
  }

  editingAddressId = null;
  refreshAddressBook();
  toast(isNew ? "Đã thêm địa chỉ giao hàng." : "Đã cập nhật địa chỉ.");
};

formHandlers.password = (form) => {
  const values = readForm(form);
  const errors = {};

  if (values.currentPassword === "") {
    errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
  }

  if (values.newPassword === "") {
    errors.newPassword = "Vui lòng nhập mật khẩu mới";
  } else if (values.newPassword.length < 6) {
    errors.newPassword = "Mật khẩu mới phải có ít nhất 6 ký tự";
  }

  if (values.confirmPassword === "") {
    errors.confirmPassword = "Vui lòng xác nhận mật khẩu mới";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp";
  }

  if (showFormErrors(form, errors)) {
    return;
  }

  const result = changePassword(values.currentPassword, values.newPassword);

  if (!result.ok) {
    showFormErrors(form, { currentPassword: result.message });
    toast(result.message, "error");

    return;
  }

  form.reset();
  toast("Đổi mật khẩu thành công.");
};

// ---------- Thanh toán và đặt hàng ----------

// Mã đơn hàng vừa đặt (sau khi đặt, giỏ hàng được làm trống)
let placedOrderId = null;

// Mã giảm giá đang áp dụng ở trang thanh toán (null: chưa dùng mã).
let checkoutVoucher = null;

// Tổng tiền của giỏ hàng kèm mã đang áp dụng. Tính lại mỗi lần, vì giỏ hàng
// hoặc tài khoản có thể đã thay đổi. voucher: kết quả kiểm tra mã (hoặc null).
function checkoutTotals(lines) {
  const subtotal = calculateTotals(lines).subtotal;
  const voucher = checkoutVoucher ? applyVoucher(checkoutVoucher, subtotal) : null;

  return {
    ...calculateTotals(lines, voucher && voucher.ok ? voucher.discount : 0),
    voucher,
  };
}

// Cập nhật số tiền trên trang thanh toán mà không vẽ lại cả trang
// (giữ nguyên những gì khách đã nhập trong form).
function refreshCheckoutTotals() {
  const totals = checkoutTotals(cartLines());
  const discountRow = document.getElementById("checkout-discount-row");

  if (!discountRow) {
    return;
  }

  discountRow.hidden = totals.discount === 0;
  document.getElementById("checkout-discount-label").textContent =
    "Giảm giá" +
    (totals.voucher && totals.voucher.ok ? " (" + totals.voucher.code + ")" : "");
  document.getElementById("checkout-discount").textContent =
    "−" + money(totals.discount);
  document.getElementById("checkout-total").textContent = money(totals.total);
  document.querySelector(".bank-qr-slot").innerHTML = bankQrHtml(totals.total);

  const status = document.getElementById("voucher-status");
  const applied = Boolean(totals.voucher && totals.voucher.ok);

  status.textContent = applied
    ? "Đã áp dụng " + totals.voucher.code + ": " + totals.voucher.description
    : "";
  document.querySelector('[data-action="apply-voucher"]').hidden = applied;
  document.querySelector('[data-action="remove-voucher"]').hidden = !applied;

  const hint = document.getElementById("first-order-hint");

  if (hint) {
    hint.hidden = checkoutVoucher === FIRST_ORDER_CODE;
  }
}

function applyCheckoutVoucher(code) {
  const lines = cartLines();
  const result = applyVoucher(code, calculateTotals(lines).subtotal);
  const error = document.getElementById("voucher-error");

  if (!result.ok) {
    error.textContent = result.message;
    return;
  }

  error.textContent = "";
  checkoutVoucher = result.code;
  document.getElementById("voucher-input").value = result.code;
  refreshCheckoutTotals();
  toast("Đã áp dụng mã " + result.code + ": " + result.description + ".");
}

actions["apply-voucher"] = () => {
  applyCheckoutVoucher(document.getElementById("voucher-input").value);
};

actions["use-first-order-code"] = () => {
  applyCheckoutVoucher(FIRST_ORDER_CODE);
};

actions["remove-voucher"] = () => {
  checkoutVoucher = null;
  document.getElementById("voucher-input").value = "";
  document.getElementById("voucher-error").textContent = "";
  refreshCheckoutTotals();
};

// Enter trong ô mã giảm giá chỉ áp dụng mã, không gửi đơn hàng.
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.id === "voucher-input") {
    event.preventDefault();
    applyCheckoutVoucher(event.target.value);
  }
});

// Khung chuyển khoản ngân hàng (BANK và vietQrImage nằm trong scripts/vietqr.js).
// - Chưa đặt hàng (chưa có mã đơn): chỉ hiện thông tin tài khoản, chưa có mã QR,
//   để khách không chuyển tiền thiếu mã đơn.
// - Đã có mã đơn: mã QR có sẵn đúng số tiền và nội dung chuyển khoản là mã đơn.
function bankQrHtml(amount, orderId) {
  const qr = orderId
    ? '<img src="' +
      vietQrImage(amount, orderId) +
      '" alt="Mã QR chuyển khoản ' +
      esc(money(amount)) +
      " cho đơn " +
      esc(orderId) +
      '" />'
    : "";
  const content = orderId
    ? "<strong>" + esc(orderId) + "</strong>"
    : '<span class="muted">mã đơn hàng</span>';
  const heading = orderId
    ? "Quét mã QR bằng ứng dụng ngân hàng: số tiền và nội dung đã có sẵn"
    : "Thông tin chuyển khoản";
  const note = orderId
    ? "Cửa hàng sẽ xác nhận và giao hàng sau khi nhận được tiền chuyển khoản."
    : "Mã QR có sẵn số tiền và mã đơn hàng sẽ hiện ngay sau khi bạn bấm Đặt hàng.";

  return /* HTML */ `
    <div class="bank-qr">
      ${qr}
      <div>
        <p><strong>${heading}</strong></p>
        <p>
          <span class="muted">Ngân hàng:</span>
          <strong>${esc(BANK.name)}</strong>
        </p>
        <p>
          <span class="muted">Chủ tài khoản:</span>
          <strong>${esc(BANK.accountName)}</strong>
        </p>
        <p>
          <span class="muted">Số tài khoản:</span>
          <strong>${esc(BANK.accountNumber)}</strong>
        </p>
        <p>
          <span class="muted">Số tiền:</span>
          <strong class="price">${money(amount)}</strong>
        </p>
        <p>
          <span class="muted">Nội dung chuyển khoản:</span>
          ${content}
        </p>
        <p class="muted">${note}</p>
      </div>
    </div>
  `;
}

function renderCheckoutPage() {
  const lines = cartLines();

  showView("page");
  document.title = "Thanh toán — KhaiHoanShop";
  window.scrollTo({ top: 0, behavior: "instant" });

  // Tài khoản quản trị viên không được đặt hàng.
  if (isAdmin()) {
    pageRoot.innerHTML = /* HTML */ `
      <section class="page-section">
        <div class="wrap notice-box">
          <h1 role="status">${esc(ADMIN_CANNOT_BUY)}</h1>
          <div class="buttons center">
            <a
              class="btn"
              href="#quan-tri"
            >
              Về trang quản trị
            </a>
          </div>
        </div>
      </section>
    `;

    return;
  }

  // Vừa đặt xong: giỏ hàng đã trống nên hiện thông báo thành công.
  if (placedOrderId && lines.length === 0) {
    const placed = orders.find((order) => order.id === placedOrderId);
    const bankQr =
      placed && placed.payment === "bank" ? bankQrHtml(placed.total, placed.id) : "";
    const orderLink = currentUser()
      ? '<a class="btn" href="#tai-khoan/orders">Xem đơn hàng của tôi</a>'
      : "";

    pageRoot.innerHTML = /* HTML */ `
      <section class="page-section">
        <div class="wrap notice-box">
          <h1 role="status">Đặt hàng thành công!</h1>
          <p>
            Cảm ơn bạn đã mua sắm tại KhaiHoanShop. Mã đơn hàng của bạn là
            <strong>${esc(placedOrderId)}</strong>
            .
          </p>
          ${bankQr}
          <div class="buttons center">
            ${orderLink}
            <a
              class="btn light"
              href="#tat-ca"
            >
              Tiếp tục mua sắm
            </a>
          </div>
        </div>
      </section>
    `;

    return;
  }

  if (lines.length === 0) {
    pageRoot.innerHTML = /* HTML */ `
      <section class="page-section">
        <div class="wrap notice-box">
          <h1>Giỏ hàng của bạn đang trống</h1>
          <a
            class="btn"
            href="#tat-ca"
          >
            Tiếp tục mua sắm
          </a>
        </div>
      </section>
    `;

    return;
  }

  // Khách đã đăng nhập và có sổ địa chỉ: chỉ chọn một địa chỉ (không sửa tại đây).
  // Khách vãng lai, hoặc đã đăng nhập nhưng sổ địa chỉ trống: nhập địa chỉ.
  const user = currentUser();
  const savedAddresses = (user && user.addresses) || [];
  const totals = checkoutTotals(lines);
  let shippingHtml;

  if (user && savedAddresses.length > 0) {
    const firstUsable = savedAddresses.find((item) => isProvince(item.province));
    const options = savedAddresses
      .map((item) => {
        const usable = isProvince(item.province);
        const checked = firstUsable && item.id === firstUsable.id;

        return /* HTML */ `
          <label class="address-option ${usable ? "" : "disabled"}">
            <input
              type="radio"
              name="shippingAddress"
              value="${esc(item.id)}"
              ${checked ? "checked" : ""}
              ${usable ? "" : "disabled"}
            />
            <span>
              <strong>${esc(item.fullName)}</strong>
              <span class="muted">· ${esc(item.phone)}</span>
              <span class="address-line">${esc(formatAddress(item))}</span>
              ${usable
                ? ""
                : '<span class="address-warning">Tỉnh / thành phố cũ: cần sửa trong sổ địa chỉ trước khi dùng.</span>'}
            </span>
          </label>
        `;
      })
      .join("");

    shippingHtml = /* HTML */ `
      <div class="address-head">
        <h2>Thông tin giao hàng</h2>
        <a href="#tai-khoan/address">Quản lý sổ địa chỉ</a>
      </div>
      <p class="muted">
        Chọn địa chỉ nhận hàng. Muốn đổi thông tin, hãy sửa trong sổ địa chỉ.
      </p>
      <div class="address-options">${options}</div>
      <p
        class="field-error"
        data-error-for="shippingAddress"
      ></p>
      <p class="muted">
        Email nhận thông báo:
        <strong>${esc(user.email)}</strong>
      </p>
    `;
  } else {
    shippingHtml = /* HTML */ `
      <h2>Thông tin giao hàng</h2>
      ${user
        ? '<p class="address-note">Bạn chưa có địa chỉ trong sổ địa chỉ. Địa chỉ nhập dưới đây sẽ được lưu lại cho lần mua sau.</p>'
        : ""}
      ${addressFieldsHtml({
        fullName: user ? user.fullName : "",
        phone: user ? user.phone : "",
      })}
      ${user
        ? ""
        : fieldHtml({
            name: "email",
            label: "Email",
            type: "email",
            autocomplete: "email",
          })}
    `;
  }

  const summaryItems = lines
    .map(
      (line) => /* HTML */ `
        <li>
          <div>
            <strong>${esc(line.product.name)}</strong>
            <span>${esc(line.product.pack)} · Số lượng: ${line.quantity}</span>
          </div>
          <b>${money(line.product.price * line.quantity)}</b>
        </li>
      `,
    )
    .join("");

  pageRoot.innerHTML = /* HTML */ `
    <section class="page-section">
      <div class="wrap">
        <h1 class="page-title">Thanh toán</h1>
        <form
          class="checkout-layout"
          data-form="checkout"
          novalidate
        >
          <div class="checkout-main">
            <section class="panel">
              ${shippingHtml}
              ${textareaHtml({
                name: "note",
                label: "Ghi chú đơn hàng (không bắt buộc)",
              })}
            </section>
            <fieldset class="panel">
              <legend>Phương thức thanh toán</legend>
              <label class="check">
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked
                />
                Thanh toán khi nhận hàng (COD)
              </label>
              <label class="check">
                <input
                  type="radio"
                  name="payment"
                  value="bank"
                />
                Chuyển khoản ngân hàng
              </label>
              <div class="bank-qr-slot">${bankQrHtml(totals.total)}</div>
            </fieldset>
            ${!user || isFirstOrder(user)
              ? /* HTML */ `
                  <div
                    class="first-order-hint"
                    id="first-order-hint"
                    ${checkoutVoucher === FIRST_ORDER_CODE ? "hidden" : ""}
                  >
                    <div>
                      <strong>
                        🎁 Ưu đãi đơn đầu tiên: giảm ${FIRST_ORDER_PERCENT}%
                      </strong>
                      <p>
                        Nhập mã
                        <b>${FIRST_ORDER_CODE}</b>
                        ${user
                          ? "cho đơn hàng đầu tiên của tài khoản."
                          : "— cần đăng nhập, áp dụng cho đơn đầu tiên của tài khoản."}
                      </p>
                    </div>
                    ${user
                      ? '<button type="button" class="btn" data-action="use-first-order-code">Dùng mã này</button>'
                      : '<a href="#" class="btn light" data-login>Đăng nhập</a>'}
                  </div>
                `
              : ""}
          </div>
          <aside class="panel checkout-summary">
            <h2>Đơn hàng của bạn</h2>
            <ul class="summary-items">
              ${summaryItems}
            </ul>
            <div class="voucher-box">
              <label for="voucher-input">Mã giảm giá</label>
              <div class="voucher-row">
                <input
                  id="voucher-input"
                  type="text"
                  placeholder="Nhập mã"
                  value="${esc(checkoutVoucher || "")}"
                  autocomplete="off"
                />
                <button
                  type="button"
                  class="btn"
                  data-action="apply-voucher"
                  ${totals.voucher && totals.voucher.ok ? "hidden" : ""}
                >
                  Áp dụng
                </button>
                <button
                  type="button"
                  class="btn light"
                  data-action="remove-voucher"
                  ${totals.voucher && totals.voucher.ok ? "" : "hidden"}
                >
                  Bỏ mã
                </button>
              </div>
              <p
                class="field-error"
                id="voucher-error"
              >
                ${totals.voucher && !totals.voucher.ok
                  ? esc(totals.voucher.message)
                  : ""}
              </p>
              <p
                class="voucher-status"
                id="voucher-status"
              >
                ${totals.voucher && totals.voucher.ok
                  ? "Đã áp dụng " +
                    esc(totals.voucher.code) +
                    ": " +
                    esc(totals.voucher.description)
                  : ""}
              </p>
            </div>
            <dl class="order-totals">
              <div>
                <dt>Tạm tính</dt>
                <dd>${money(totals.subtotal)}</dd>
              </div>
              <div>
                <dt>Phí vận chuyển</dt>
                <dd>${money(totals.shipping)}</dd>
              </div>
              <div
                id="checkout-discount-row"
                ${totals.discount === 0 ? "hidden" : ""}
              >
                <dt id="checkout-discount-label">
                  Giảm
                  giá${totals.voucher && totals.voucher.ok
                    ? " (" + esc(totals.voucher.code) + ")"
                    : ""}
                </dt>
                <dd id="checkout-discount">−${money(totals.discount)}</dd>
              </div>
              <div class="grand">
                <dt>Tổng cộng</dt>
                <dd id="checkout-total">${money(totals.total)}</dd>
              </div>
            </dl>
            <p
              class="form-error"
              data-form-error
              role="alert"
            ></p>
            <button
              class="btn full"
              type="submit"
            >
              Đặt hàng
            </button>
            <a
              class="back-link"
              href="#"
              data-action="open-cart"
            >
              Quay lại giỏ hàng
            </a>
          </aside>
        </form>
      </div>
    </section>
  `;
}

actions["open-cart"] = () => {
  document.getElementById("cart-dialog").showModal();
};

formHandlers.checkout = (form) => {
  if (isAdmin()) {
    toast(ADMIN_CANNOT_BUY, "error");
    return;
  }

  const values = readForm(form);
  const user = currentUser();
  const savedAddresses = (user && user.addresses) || [];
  const errorLine = form.querySelector("[data-form-error]");
  let customer;
  let shipping;

  if (user && savedAddresses.length > 0) {
    const chosen = savedAddresses.find(
      (item) => item.id === values.shippingAddress && isProvince(item.province),
    );

    if (!chosen) {
      showFormErrors(form, {
        shippingAddress:
          "Vui lòng chọn địa chỉ giao hàng (hoặc cập nhật lại trong sổ địa chỉ).",
      });
      errorLine.textContent = "Vui lòng chọn địa chỉ giao hàng.";
      return;
    }

    customer = { fullName: chosen.fullName, phone: chosen.phone, email: user.email };
    shipping = toShipping(chosen);
  } else {
    const errors = validateAddressValues(values);

    // Khách đã đăng nhập dùng email của tài khoản, khách vãng lai phải nhập email.
    if (!user) {
      if (!String(values.email || "").trim()) errors.email = "Vui lòng nhập email";
      else if (!isValidEmail(values.email))
        errors.email = "Email phải là địa chỉ Gmail (ví dụ: ten@gmail.com)";
    }

    if (showFormErrors(form, errors)) {
      errorLine.textContent = "Vui lòng kiểm tra lại các thông tin được đánh dấu.";
      return;
    }

    customer = {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      email: normalizeEmail(user ? user.email : values.email),
    };
    shipping = {
      province: values.province,
      ward: values.ward.trim(),
      address: values.address.trim(),
    };

    // Khách đã đăng nhập nhưng sổ địa chỉ trống: lưu địa chỉ này làm địa chỉ đầu tiên.
    if (user) {
      saveAddress(values);
    }
  }

  errorLine.textContent = "";

  const lines = cartLines();
  const totals = checkoutTotals(lines);

  // Mã đã áp dụng nhưng không còn hợp lệ (ví dụ vừa đăng xuất): không cho đặt hàng.
  if (totals.voucher && !totals.voucher.ok) {
    document.getElementById("voucher-error").textContent = totals.voucher.message;
    errorLine.textContent =
      "Mã giảm giá không còn dùng được. Hãy bỏ mã hoặc nhập mã khác.";
    return;
  }

  // Tạo đơn hàng (lưu trong LocalStorage) rồi làm trống giỏ hàng.
  const order = placeOrder({
    userId: user ? user.id : null,
    customer,
    shipping,
    note: values.note.trim(),
    payment: values.payment,
    items: lines.map((line) => ({
      productId: line.product.id,
      name: line.product.name,
      image: line.product.image,
      pack: line.product.pack,
      price: line.product.price,
      quantity: line.quantity,
      stockUnits: line.product.count,
    })),
    subtotal: totals.subtotal,
    shippingFee: totals.shipping,
    discount: totals.discount,
    voucher: totals.voucher && totals.voucher.ok ? totals.voucher.code : undefined,
    total: totals.total,
  });

  checkoutVoucher = null;

  clearCart();
  placedOrderId = order.id;
  toast("Đặt hàng thành công. Mã đơn: " + order.id);
  renderCheckoutPage();
};
