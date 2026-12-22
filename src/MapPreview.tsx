import React from 'react';
import {Text, View} from 'react-native';
// Browser mode is a preview, not a live GPS-sharing environment.
export default function MapPreview({dark}: {uri:string;dark:boolean}) {
  return <View style={{padding:20,borderRadius:14,backgroundColor:dark?'#232F2D':'#E9F2F0'}}><Text style={{color:dark?'#D4E6E3':'#254541'}}>Live maps are available in the native mobile build.</Text></View>;
}
