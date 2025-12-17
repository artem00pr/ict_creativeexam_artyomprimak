const API_URL = "http://localhost:3001/items";
let allRoles = [];

$(document).ready(function () {
    loadRoles();
    loadDBStatus();

    $("#saveBtn").click(saveRole);
    $("#clearBtn").click(clearForm);

    $("#searchInput").on("input", applyFilters);
    $("#levelFilter").on("change", applyFilters);
});

/* ===================== */
/* DB MODE */
/* ===================== */

function setDB(db) {
    $.post(`http://localhost:3001/mode/${db}`)
        .done(() => {
            showMessage(`Database switched to ${db}`, "success");
            loadDBStatus();
            loadRoles();
        })
        .fail(() => showMessage("Failed to switch database", "error"));
}

function loadDBStatus() {
    $.get("http://localhost:3001/mode", function (data) {
        $("#dbStatus").text(`Active database: ${data.mode.toUpperCase()}`);
    });
}

function clearMongo() {
    if (!confirm("Clear all MongoDB roles?")) return;

    $.ajax({
        url: "http://localhost:3001/mongo/clear",
        type: "DELETE",
        success: function () {
            showMessage("MongoDB cleared", "success");
            loadRoles();
        },
        error: () => showMessage("MongoDB mode is not active", "error")
    });
}

/* ===================== */
/* UI HELPERS */
/* ===================== */

function showMessage(text, type) {
    const msg = $("#message");
    msg.removeClass().addClass(type).text(text).fadeIn();
    setTimeout(() => msg.fadeOut(), 3000);
}

/* ===================== */
/* CRUD */
/* ===================== */

function loadRoles() {
    $.get(API_URL, function (data) {
        allRoles = data;
        renderTable(allRoles);
    });
}

function renderTable(roles) {
    const table = $("#rolesTable");
    table.empty();

    if (roles.length === 0) {
        table.append('<tr><td colspan="4" class="center" style="padding:40px; color:#94a3b8;">No roles found</td></tr>');
        return;
    }

    roles.forEach(role => {
        const badgeClass = role.level == 1 ? 'l1' : (role.level == 2 ? 'l2' : 'l3');

        table.append(`
            <tr>
                <td><code style="background:#f1f5f9; padding:4px 8px; border-radius:6px; font-weight:bold;">${role.id}</code></td>
                <td>
                    <span class="role-name">${role.name}</span>
                    <span class="role-desc">${role.description}</span>
                </td>
                <td class="center"><span class="badge ${badgeClass}">LVL ${role.level}</span></td>
                <td class="center">
                    <i class="fas fa-pen-to-square action-icon edit-btn" onclick="editRole(${role.id}, '${role.name}', '${role.description}', ${role.level})"></i>
                    <i class="fas fa-trash-can action-icon delete-btn" onclick="deleteRole(${role.id})"></i>
                </td>
            </tr>
        `);
    });
}

function applyFilters() {
    const searchText = $("#searchInput").val().toLowerCase();
    const level = $("#levelFilter").val();

    const filtered = allRoles.filter(role => {
        const matchesText =
            role.name.toLowerCase().includes(searchText) ||
            role.description.toLowerCase().includes(searchText);

        const matchesLevel = !level || role.level.toString() === level;
        return matchesText && matchesLevel;
    });

    renderTable(filtered);
}

function saveRole() {
    const role = {
        id: Number($("#id").val()),
        name: $("#name").val(),
        description: $("#description").val(),
        level: Number($("#level").val())
    };

    if (!role.id || !role.name) {
        showMessage("ID and name are required", "error");
        return;
    }

    $.get(API_URL + "/" + role.id)
        .done(() => updateRole(role))
        .fail(() => createRole(role));
}

function createRole(role) {
    $.ajax({
        url: API_URL,
        type: "POST",
        contentType: "application/json",
        data: JSON.stringify(role),
        success: function () {
            showMessage("Role created successfully!", "success");
            loadRoles();
            clearForm();
        },
        error: (xhr) => showMessage(xhr.responseJSON?.error || "Failed", "error")
    });
}

function updateRole(role) {
    $.ajax({
        url: API_URL + "/" + role.id,
        type: "PUT",
        contentType: "application/json",
        data: JSON.stringify(role),
        success: function () {
            showMessage("Role updated successfully!", "success");
            loadRoles();
            clearForm();
        },
        error: () => showMessage("Failed to update role", "error")
    });
}

function deleteRole(id) {
    if (confirm(`Delete role #${id}?`)) {
        $.ajax({
            url: API_URL + "/" + id,
            type: "DELETE",
            success: function () {
                showMessage("Role deleted", "success");
                loadRoles();
            },
            error: () => showMessage("Failed to delete role", "error")
        });
    }
}

function editRole(id, name, description, level) {
    $("#id").val(id);
    $("#name").val(name);
    $("#description").val(description);
    $("#level").val(level);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function clearForm() {
    $("#id, #name, #description, #level").val("");
}
