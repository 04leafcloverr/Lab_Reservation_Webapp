document.addEventListener("DOMContentLoaded", () => {

    const editBtn = document.getElementById("editBtn");
    const cancelBtn = document.getElementById("cancelEdit");
    const saveBtn = document.getElementById("saveEdit");

    const normalView = document.getElementById("normalView");
    const hiddenView = document.getElementById("hiddenView");
    const editView = document.getElementById("editView");

    const hideBtn = document.getElementById("hideBtn");
    const showBtn = document.getElementById("showBtn");

    const actionButtons = document.getElementById("actionButtons");
    const showButtonDiv = document.getElementById("showButtonDiv");



    // EDIT PROFILE
    editBtn.addEventListener("click", () => {

        normalView.style.display = "none";
        editView.style.display = "block";

        actionButtons.style.display = "none";
    });



    cancelBtn.addEventListener("click", () => {

        editView.style.display = "none";
        normalView.style.display = "block";

        actionButtons.style.display = "flex";
    });



    saveBtn.addEventListener("click", () => {

        const courseCode = document.getElementById("editCourseCode").value;
        const description = document.getElementById("editDescription").value;

        document.getElementById("displayCourseCode").innerText = courseCode;
        document.getElementById("displayDescription").innerText = description;

        editView.style.display = "none";
        normalView.style.display = "block";

        actionButtons.style.display = "flex";
    });



    // HIDE DETAILS
    hideBtn.addEventListener("click", () => {

        normalView.style.display = "none";
        hiddenView.style.display = "block";

        actionButtons.style.display = "none";
        showButtonDiv.style.display = "block";
    });



    // SHOW DETAILS
    showBtn.addEventListener("click", () => {

        hiddenView.style.display = "none";
        normalView.style.display = "block";

        showButtonDiv.style.display = "none";
        actionButtons.style.display = "flex";
    });



    // AVATAR PREVIEW
    const avatarInput = document.getElementById("avatarFileInput");
    const avatarPreview = document.getElementById("avatarPreviewContent");

    avatarInput.addEventListener("change", (event) => {

        const file = event.target.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = function(e) {

            avatarPreview.innerHTML = `<img src="${e.target.result}">`;
        };

        reader.readAsDataURL(file);

    });

});