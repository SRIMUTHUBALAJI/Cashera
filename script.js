const links = document.querySelectorAll(".nav-links a");
links.forEach(link=>{
    if(link.href === window.location.href){
        link.style.opacity="0.7";
    }
});
function googleLogin(){
    window.location.href = "/auth/google";
}
function microsoftLogin(){
    window.location.href = "/auth/microsoft";
}