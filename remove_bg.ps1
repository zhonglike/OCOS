Add-Type -AssemblyName System.Drawing

$srcDir = "E:\OCOS\src\assets\logo"
$files = Get-ChildItem $srcDir -Filter "*.jpeg"

foreach ($f in $files) {
    Write-Output "Processing: $($f.Name)..."
    $img = [System.Drawing.Image]::FromFile($f.FullName)
    $bmp = New-Object System.Drawing.Bitmap($img)
    $result = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    for ($y = 0; $y -lt $bmp.Height; $y++) {
        for ($x = 0; $x -lt $bmp.Width; $x++) {
            $p = $bmp.GetPixel($x, $y)
            $r = $p.R; $g = $p.G; $b = $p.B
            $mx = $r; if ($g -gt $mx) { $mx = $g }; if ($b -gt $mx) { $mx = $b }
            if ($r -gt 235 -and $g -gt 235 -and $b -gt 235) {
                $result.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, $r, $g, $b))
            } elseif ($r -gt 200 -and $g -gt 200 -and $b -gt 200) {
                $alpha = [int]((1 - ($mx - 200) / 55) * 255)
                if ($alpha -lt 0) { $alpha = 0 }
                if ($alpha -gt 255) { $alpha = 255 }
                $result.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $r, $g, $b))
            } else {
                $result.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $r, $g, $b))
            }
        }
    }

    $outPath = [System.IO.Path]::ChangeExtension($f.FullName, ".png")
    $result.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    $result.Dispose()
    $img.Dispose()
    Write-Output "  -> Saved PNG with transparency"
}

Write-Output "Done!"
