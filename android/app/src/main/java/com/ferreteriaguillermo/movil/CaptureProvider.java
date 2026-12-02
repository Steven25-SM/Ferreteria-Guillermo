package com.ferreteriaguillermo.movil;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Shares only the temporary camera output; never exposes arbitrary filesystem paths. */
public class CaptureProvider extends ContentProvider {
    private File file(Uri uri) throws FileNotFoundException {
        if (!"/capture.jpg".equals(uri.getPath())) throw new FileNotFoundException();
        return new File(getContext().getCacheDir(),"capture.jpg");
    }
    @Override public boolean onCreate(){return true;}
    @Override public String getType(Uri uri){return "image/jpeg";}
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        int flags=mode.contains("w") ? ParcelFileDescriptor.MODE_READ_WRITE|ParcelFileDescriptor.MODE_CREATE|ParcelFileDescriptor.MODE_TRUNCATE : ParcelFileDescriptor.MODE_READ_ONLY;
        return ParcelFileDescriptor.open(file(uri),flags);
    }
    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] arguments,String sort){
        String[] columns=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;
        MatrixCursor cursor=new MatrixCursor(columns);
        try{File image=file(uri);Object[] values=new Object[columns.length];for(int n=0;n<columns.length;n++)values[n]=OpenableColumns.DISPLAY_NAME.equals(columns[n])?"foto-producto.jpg":OpenableColumns.SIZE.equals(columns[n])?image.length():null;cursor.addRow(values);}catch(FileNotFoundException ignored){}
        return cursor;
    }
    @Override public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues values,String selection,String[] arguments){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String selection,String[] arguments){throw new UnsupportedOperationException();}
}
