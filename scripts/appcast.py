"""Writes build/appcast.xml for Sparkle from sign_update output."""
import sys, re, datetime, html
sig_line, version, build, tag, notes = sys.argv[1:6]
sig = re.search(r'sparkle:edSignature="([^"]+)"', sig_line).group(1)
length = re.search(r'length="(\d+)"', sig_line).group(1)
url = f"https://github.com/mabdulhadi0208-afk/Aether/releases/download/{tag}/Aether.dmg"
date = datetime.datetime.now(datetime.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")
xml = f'''<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle">
  <channel>
    <title>Aether</title>
    <item>
      <title>Aether {version}</title>
      <pubDate>{date}</pubDate>
      <sparkle:version>{build}</sparkle:version>
      <sparkle:shortVersionString>{version}</sparkle:shortVersionString>
      <sparkle:minimumSystemVersion>13.0</sparkle:minimumSystemVersion>
      <description><![CDATA[<h3>What's new in Aether {version}</h3><p>{html.escape(notes)}</p>]]></description>
      <enclosure url="{url}" length="{length}" type="application/octet-stream" sparkle:edSignature="{sig}"/>
    </item>
  </channel>
</rss>
'''
open("build/appcast.xml", "w").write(xml)
print("Wrote build/appcast.xml")
