/**
 * A function to determine if the user is accessing the website from a mobile device.
 *
 * @return {boolean} Returns true if the user is on a mobile device, otherwise false.
 */
function isMobile() 
{   
    var foundMobile = false;
    var mobile = ['iphone', 'ipad', 'android', 'blackberry', 'nokia', 'opera mini', 'windows mobile', 'windows phone', 'iemobile'];
    for (var i in mobile) 
        if (navigator.userAgent.toLowerCase().indexOf(mobile[i].toLowerCase()) > 0) 
            foundMobile = true;

    return foundMobile;
        
}

function init()
{
    if(isMobile())
        location.assign('mobile.html');
    else
        location.assign('login.html');
}