import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
type Props = { uri: string; dark: boolean };
export default function MapPreview({ uri, dark }: Props) {
  const [failed,setFailed] = useState(false);
  const fg=dark?'#D4E6E3':'#254541';
  if (failed) return <View style={[styles.fallback,{backgroundColor:dark?'#232F2D':'#E9F2F0'}]}><Text style={{color:fg,textAlign:'center'}}>Map unavailable. Check your connection or use Open in Maps.</Text></View>;
  return <View style={styles.frame}>
    <WebView
      source={{uri}} style={{flex:1,backgroundColor:dark?'#232F2D':'#E9F2F0'}}
      originWhitelist={['https://www.openstreetmap.org']}
      onShouldStartLoadWithRequest={request => request.url.startsWith('https://www.openstreetmap.org/export/embed.html?')}
      startInLoadingState
      renderLoading={() => <View style={styles.loader}><ActivityIndicator color="#247C71"/></View>}
      onError={() => setFailed(true)} onHttpError={() => setFailed(true)}
      thirdPartyCookiesEnabled={false} sharedCookiesEnabled={false} setSupportMultipleWindows={false}
      geolocationEnabled={false} allowFileAccess={false}
      accessibilityLabel="OpenStreetMap location preview"
    />
    <Text style={{fontSize:11,color:fg,padding:7}}>© OpenStreetMap contributors · internet required</Text>
  </View>;
}
const styles=StyleSheet.create({frame:{height:240,borderRadius:14,overflow:'hidden'},fallback:{height:140,padding:20,justifyContent:'center',borderRadius:14},loader:{position:"absolute",top:0,bottom:0,left:0,right:0,alignItems:'center',justifyContent:'center'}});
