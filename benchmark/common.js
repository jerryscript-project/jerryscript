function getParameterByName(name) {
  name = name.replace(/[\[]/, "\\[").replace(/[\]]/, "\\]");
  var regex = new RegExp("[\\?&]" + name + "=([^&#]*)"),
      results = regex.exec(location.search);
  if (results === null) {
    return "";
  }
  try {
    return decodeURIComponent(results[1].replace(/\+/g, " "));
  } catch (e) {
    // Malformed percent encoding: treat the value as absent so existing
    // defaults apply instead of aborting page initialization.
    return "";
  }
}

